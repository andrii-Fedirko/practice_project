import assert from "node:assert/strict";
import test from "node:test";
import { buildQuestionPrompt } from "../services/ragService.js";

test("builds a numbered context followed by the user's question", () => {
  assert.equal(
    buildQuestionPrompt(
      [
        { content: "Title: Game Night\nReview: I liked this comedy." },
        { content: "Title: Paddington 2\nReview: I enjoyed this comedy." },
      ],
      "Which comedies did I like?"
    ),
    "CONTEXT:\n[1]\nTitle: Game Night\nReview: I liked this comedy.\n\n[2]\nTitle: Paddington 2\nReview: I enjoyed this comedy.\n\nQUESTION:\nWhich comedies did I like?"
  );
});

test("clearly represents empty retrieval context", () => {
  assert.equal(
    buildQuestionPrompt([], "What is my favorite color?"),
    "CONTEXT:\nЗаписів, що відповідають запитанню, не знайдено.\n\nQUESTION:\nWhat is my favorite color?"
  );
});
