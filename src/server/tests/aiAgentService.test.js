import assert from "node:assert/strict";
import test from "node:test";
import { createAiAgentService } from "../services/aiAgentService.js";

const movies = [
  {
    id: "movie-1",
    title: "Arrival",
    genre: "Science fiction, drama",
    status: "хочу подивитися",
    review: "",
    rating: null,
    mood: null,
  },
  {
    id: "movie-2",
    title: "Coco",
    genre: "Animation, family",
    status: "переглянуто",
    review: "Lovely film",
    rating: 5,
    mood: "positive",
  },
];

function toolResponse(name, args) {
  return {
    message: {
      role: "assistant",
      content: "",
      tool_calls: [
        { function: { name, arguments: args } },
      ],
    },
  };
}

test("reads existing entries before applying a status-only update", async () => {
  const responses = [
    toolResponse("list_movies", {}),
    toolResponse("update_status", {
      movie_id: "movie-1",
      status: "переглянуто",
    }),
    { message: { role: "assistant", content: "Статус Arrival змінено." } },
  ];
  const updates = [];
  const service = createAiAgentService({
    chat: async () => responses.shift(),
    getMovies: async () => movies,
    updateMovie: async (id, patch) => {
      updates.push({ id, patch });
      return { ...movies[0], ...patch };
    },
  });

  const result = await service.runAiAgent("Познач Arrival як переглянутий");

  assert.deepEqual(updates, [
    { id: "movie-1", patch: { status: "переглянуто" } },
  ]);
  assert.deepEqual(
    result.actions.map(({ tool }) => tool),
    ["list_movies", "update_status"]
  );
  assert.equal(result.actions[1].result.includes("переглянуто"), true);
});

test("records an error instead of updating an unknown ID or invalid status", async () => {
  const responses = [
    toolResponse("list_movies", {}),
    toolResponse("update_status", {
      movie_id: "movie-1",
      status: "у процесі",
    }),
    toolResponse("update_status", {
      movie_id: "invented",
      status: "переглянуто",
    }),
    { message: { role: "assistant", content: "Запис не знайдено." } },
  ];
  let updateCalled = false;
  const service = createAiAgentService({
    chat: async () => responses.shift(),
    getMovies: async () => movies,
    updateMovie: async () => {
      updateCalled = true;
      return null;
    },
  });

  const result = await service.runAiAgent("Онови статус запису");

  assert.equal(updateCalled, false);
  assert.match(result.actions[1].result, /^Error: Неприпустимий статус/u);
  assert.match(result.actions[2].result, /^Error: Запис з ID/u);
});

test("requires list_movies before status updates and caps model iterations at five", async () => {
  let chatCalls = 0;
  const service = createAiAgentService({
    chat: async () => {
      chatCalls += 1;
      return toolResponse("update_status", {
        movie_id: "movie-1",
        status: "переглянуто",
      });
    },
    getMovies: async () => movies,
    updateMovie: async () => {
      throw new Error("Should not be called");
    },
  });

  const result = await service.runAiAgent("Зміни статус");

  assert.equal(chatCalls, 5);
  assert.equal(result.actions.length, 5);
  assert.ok(result.actions.every((action) => /Спочатку викличте list_movies/u.test(action.result)));
  assert.match(result.answer, /відведену кількість кроків/u);
});

test("filters entries by status and a case-insensitive genre fragment", async () => {
  const responses = [
    toolResponse("list_movies", {
      status: "хочу подивитися",
      genre: "SCIENCE",
    }),
    { message: { role: "assistant", content: "У списку є Arrival." } },
  ];
  const service = createAiAgentService({
    chat: async () => responses.shift(),
    getMovies: async () => movies,
  });

  const result = await service.runAiAgent("Покажи фантастику до перегляду");

  assert.deepEqual(JSON.parse(result.actions[0].result).map(({ id }) => id), [
    "movie-1",
  ]);
});

test("returns the current date through get_today", async () => {
  const responses = [
    toolResponse("get_today", {}),
    { message: { role: "assistant", content: "Сьогодні 2026-12-16." } },
  ];
  const service = createAiAgentService({
    chat: async () => responses.shift(),
    clock: () => new Date(2026, 11, 16),
  });

  const result = await service.runAiAgent("Яка сьогодні дата?");

  assert.equal(result.actions[0].result, "2026-12-16");
});

test("reports model timeouts and unavailability explicitly", async () => {
  const timeoutError = new Error("Request aborted");
  timeoutError.name = "AbortError";
  const timeoutService = createAiAgentService({
    chat: async () => {
      throw timeoutError;
    },
  });
  const unavailableService = createAiAgentService({
    chat: async () => {
      throw new Error("Connection refused");
    },
  });

  await assert.rejects(
    timeoutService.runAiAgent("Запит"),
    { message: "AI_TIMEOUT" }
  );
  await assert.rejects(
    unavailableService.runAiAgent("Запит"),
    { message: "AI_UNAVAILABLE" }
  );
});
