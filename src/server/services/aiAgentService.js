import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Ollama } from "ollama";
import {
  getMovies as getRepositoryMovies,
  updateMovie as updateRepositoryMovie,
} from "../repositories/movieRepository.js";
import { validStatuses } from "../validation/movieInput.js";

const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});
const MODEL = process.env.OLLAMA_CHAT_MODEL || "qwen3:4b-instruct";
const MAX_ITERATIONS = 5;
const REQUEST_TIMEOUT_MS = 180_000;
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
        "Читає список фільмів і серіалів, необов'язково відфільтрований за точним статусом і частиною назви жанру.",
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

export function createAiAgentService({
  chat = (request) => ollama.chat(request),
  getMovies = getRepositoryMovies,
  updateMovie = updateRepositoryMovie,
  clock = () => new Date(),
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

  async function runAiAgent(message) {
    if (typeof message !== "string" || !message.trim()) {
      throw new Error("AI_EMPTY_INPUT");
    }

    const actions = [];
    const state = { hasListedMovies: false };
    const messages = [
      { role: "system", content: ai3SystemPrompt },
      { role: "user", content: message.trim() },
    ];
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
        const response = await chat({
          model: MODEL,
          messages,
          tools,
          options: { temperature: 0.2 },
          signal: controller.signal,
        });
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
          messages.push({ role: "tool", content: result });
        }
      }

      return {
        answer:
          "Не вдалося завершити запит за відведену кількість кроків. Спробуйте сформулювати його точніше.",
        actions,
      };
    } catch (error) {
      if (controller.signal.aborted || error.name === "AbortError") {
        throw new Error("AI_TIMEOUT");
      }
      console.error("AI agent request failed:", error);
      throw new Error("AI_UNAVAILABLE");
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return { runAiAgent };
}

export const { runAiAgent } = createAiAgentService();
