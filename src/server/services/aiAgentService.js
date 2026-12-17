import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  getMovies as getRepositoryMovies,
  updateMovie as updateRepositoryMovie,
} from "../repositories/movieRepository.js";
import { validStatuses } from "../validation/movieInput.js";
import { AI_OUTPUT_TOKEN_LIMIT } from "./aiLimits.js";
import { ollama } from "./ollamaClient.js";
import { getAiTokenCounts, logAiCall } from "./aiTelemetry.js";
import { wrapPromptData } from "./promptData.js";

const MODEL = process.env.OLLAMA_CHAT_MODEL || "qwen3:4b-instruct";
const MAX_ITERATIONS = 5;
const systemPromptPath = fileURLToPath(
  new URL("../Prompts/ai3-system.txt", import.meta.url)
);
const ai3SystemPrompt = fs.readFileSync(systemPromptPath, "utf8");

const tools = [
  {
    type: "function",
    function: {
      name: "get_today",
      description: "Повертає поточну локальну дату у форматі yyyy-MM-dd.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "list_movies",
      description:
        "Читає записи колекції. Використовуй для будь-якого запиту про записи користувача, рекомендації зі списку або перевірки, чи існує фільм чи серіал. Перед оновленням статусу обов'язково знайди запис тут.",
      parameters: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: validStatuses,
            description: "Точний статус для фільтрації.",
          },
          genre: {
            type: "string",
            description: "Жанр або його частина; пошук без урахування регістру.",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_status",
      description:
        "Оновлює лише статус запису за його наявним ID. Спершу знайди запис через list_movies.",
      parameters: {
        type: "object",
        properties: {
          movie_id: { type: "string", description: "ID наявного запису." },
          status: {
            type: "string",
            enum: validStatuses,
            description: "Новий допустимий статус.",
          },
        },
        required: ["movie_id", "status"],
      },
    },
  },
];

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseToolArguments(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  }
  throw new Error("Аргументи інструмента мають бути об’єктом.");
}

function errorText(error) {
  return `Error: ${error instanceof Error ? error.message : String(error)}`;
}

function getRequiredTools(message) {
  if (/(видал|delete|remove)/iu.test(message)) {
    return [];
  }

  const requiredTools = [];
  if (/(сьогодні|сьогодн|цього тиж|цей тиж|на тижні|today|this week)/iu.test(message)) {
    requiredTools.push("get_today");
  }
  if (/(фільм|серіал|колекц|спис|запис|реліз|перегляд|подив)/iu.test(message)) {
    requiredTools.push("list_movies");
  }
  if (
    /(познач|змін.{0,12}статус|онов.{0,12}статус|перевед.{0,20}(?:у|в)|mark|set status)/iu.test(
      message
    ) &&
    !/(не змін|нічого не зм)/iu.test(message)
  ) {
    requiredTools.push("update_status");
  }
  return requiredTools;
}

function missingRequiredTools(message, actions) {
  return getRequiredTools(message).filter(
    (tool) => !actions.some((action) => action.tool === tool)
  );
}

function getRequiredToolReminder(missingTools) {
  const instructions = {
    get_today: "Виклич get_today і використовуй його результат.",
    list_movies:
      "Виклич list_movies і ґрунтуй відповідь про записи лише на його результаті.",
    update_status:
      "Спочатку виклич list_movies, потім update_status для рівно тих записів, які просив змінити користувач. Якщо користувач явно надав ID, використай саме його, навіть якщо його немає в результаті списку, щоб update_status повернув зрозумілу помилку. Не стверджуй, що статус змінено без успішного результату інструмента.",
  };
  return `Ти ще не виконав обов'язкову дію для запиту користувача. ${missingTools
    .map((tool) => instructions[tool])
    .join(" ")}`;
}

export function createAiAgentService({
  chat = (request) => ollama.chat(request),
  getMovies = getRepositoryMovies,
  updateMovie = updateRepositoryMovie,
  clock = () => new Date(),
  telemetry = logAiCall,
  now = () => Date.now(),
} = {}) {
  async function invokeTool(name, rawArguments, actions, state) {
    let args;
    let result;

    try {
      args = parseToolArguments(rawArguments);

      if (name === "get_today") {
        result = formatLocalDate(clock());
      } else if (name === "list_movies") {
        if (args.status !== undefined && !validStatuses.includes(args.status)) {
          throw new Error(
            `Неприпустимий статус. Дозволені: ${validStatuses.join(", ")}.`
          );
        }
        if (args.genre !== undefined && typeof args.genre !== "string") {
          throw new Error("Жанр має бути рядком.");
        }

        const movies = await getMovies();
        state.hasListedMovies = true;
        const filteredMovies = movies.filter((movie) => {
          const matchesStatus =
            args.status === undefined || movie.status === args.status;
          const matchesGenre =
            args.genre === undefined ||
            (typeof movie.genre === "string" &&
              movie.genre
                .toLocaleLowerCase()
                .includes(args.genre.toLocaleLowerCase()));
          return matchesStatus && matchesGenre;
        });
        result = JSON.stringify(filteredMovies);
      } else if (name === "update_status") {
        if (!state.hasListedMovies) {
          throw new Error("Спочатку викличте list_movies для пошуку запису.");
        }
        if (typeof args.movie_id !== "string" || !args.movie_id.trim()) {
          throw new Error("Потрібен ID наявного запису.");
        }
        if (!validStatuses.includes(args.status)) {
          throw new Error(
            `Неприпустимий статус. Дозволені: ${validStatuses.join(", ")}.`
          );
        }

        const movies = await getMovies();
        const movie = movies.find(
          (entry) => String(entry.id) === args.movie_id
        );
        if (!movie) {
          throw new Error(`Запис з ID "${args.movie_id}" не знайдено.`);
        }

        const updatedMovie = await updateMovie(movie.id, {
          status: args.status,
        });
        if (!updatedMovie) {
          throw new Error(`Не вдалося оновити запис з ID "${args.movie_id}".`);
        }
        result = JSON.stringify(updatedMovie);
      } else {
        throw new Error(`Невідомий інструмент "${name}".`);
      }
    } catch (error) {
      result = errorText(error);
    }

    actions.push({ tool: name, arguments: args ?? rawArguments, result });
    return typeof result === "string" ? result : JSON.stringify(result);
  }

  async function runAiAgent(message, feature = "ai-agent") {
    if (typeof message !== "string" || !message.trim()) {
      throw new Error("AI_EMPTY_INPUT");
    }

    const actions = [];
    const state = { hasListedMovies: false };
    const messages = [
      { role: "system", content: ai3SystemPrompt },
      {
        role: "user",
        content: wrapPromptData("user_request", message.trim()),
      },
    ];
    const agentStartedAt = now();
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let inputTokenSamples = 0;
    let outputTokenSamples = 0;
    let stepCount = 0;
    let agentErrorCode;

    try {
      for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
        const stepStartedAt = now();
        let response;

        try {
          response = await chat({
            model: MODEL,
            messages,
            tools,
            options: {
              temperature: 0,
              num_predict: AI_OUTPUT_TOKEN_LIMIT,
            },
          });
          telemetry({
            feature,
            durationMs: now() - stepStartedAt,
            response,
            step: iteration + 1,
          });
          const { inputTokens, outputTokens } = getAiTokenCounts(response);
          if (inputTokens !== null) {
            totalInputTokens += inputTokens;
            inputTokenSamples += 1;
          }
          if (outputTokens !== null) {
            totalOutputTokens += outputTokens;
            outputTokenSamples += 1;
          }
          stepCount += 1;
        } catch (error) {
          telemetry({
            feature,
            durationMs: now() - stepStartedAt,
            errorCode: error?.code || error?.name || "unknown",
            step: iteration + 1,
          });
          throw error;
        }

        const assistantMessage = response.message;
        if (!assistantMessage || typeof assistantMessage.content !== "string") {
          throw new Error("Модель повернула некоректну відповідь.");
        }

        const toolCalls = assistantMessage.tool_calls || [];
        if (!toolCalls.length) {
          const answer = assistantMessage.content.trim();
          if (!answer) {
            throw new Error("Модель повернула порожню відповідь.");
          }

          const missingTools = missingRequiredTools(message, actions);
          if (missingTools.length && iteration < MAX_ITERATIONS - 1) {
            messages.push(assistantMessage);
            messages.push({
              role: "user",
              content: getRequiredToolReminder(missingTools),
            });
            continue;
          }
          if (missingTools.includes("update_status")) {
            return {
              answer:
                "Не вдалося підтвердити зміну статусу: інструмент оновлення не було виконано. Запис не змінено.",
              actions,
            };
          }
          if (missingTools.length) {
            return {
              answer:
                "Не вдалося перевірити запит необхідними інструментами. Спробуйте ще раз.",
              actions,
            };
          }
          return { answer, actions };
        }

        messages.push(assistantMessage);
        for (const toolCall of toolCalls) {
          const name = toolCall?.function?.name || "";
          const result = await invokeTool(
            name,
            toolCall?.function?.arguments,
            actions,
            state
          );
          messages.push({
            role: "tool",
            content: wrapPromptData("tool_result", result),
          });
        }
      }

      return {
        answer:
          "Не вдалося завершити запит за відведену кількість кроків. Спробуйте сформулювати його точніше.",
        actions,
      };
    } catch (error) {
      agentErrorCode = error?.code || error?.name || "unknown";
      if (error.name === "AbortError") {
        throw new Error("AI_TIMEOUT");
      }
      console.error("AI agent request failed", {
        errorCode: error?.code || error?.name || "unknown",
      });
      throw new Error("AI_UNAVAILABLE");
    } finally {
      telemetry({
        feature,
        durationMs: now() - agentStartedAt,
        inputTokens: inputTokenSamples ? totalInputTokens : null,
        outputTokens: outputTokenSamples ? totalOutputTokens : null,
        errorCode: agentErrorCode,
        stepCount,
      });
    }
  }

  return { runAiAgent };
}

export const { runAiAgent } = createAiAgentService();
