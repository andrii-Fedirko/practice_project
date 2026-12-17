import assert from "node:assert/strict";
import test from "node:test";
import {
  buildQuestionPrompt,
  recoverGroundedLikedComedyAnswer,
} from "../services/ragService.js";

test("builds a numbered context followed by the user's question", () => {
  assert.equal(
    buildQuestionPrompt(
      [
        { content: "Title: Game Night\nReview: I liked this comedy." },
        { content: "Title: Paddington 2\nReview: I enjoyed this comedy." },
      ],
      "Which comedies did I like?"
    ),
    "<context>\n[1]\nTitle: Game Night\nReview: I liked this comedy.\n\n[2]\nTitle: Paddington 2\nReview: I enjoyed this comedy.\n</context>\n\n<question>\nWhich comedies did I like?\n</question>"
  );
});

test("clearly represents empty retrieval context", () => {
  assert.equal(
    buildQuestionPrompt([], "What is my favorite color?"),
    "<context>\nЗаписів, що відповідають запитанню, не знайдено.\n</context>\n\n<question>\nWhat is my favorite color?\n</question>"
  );
});

test("recovers a grounded liked-comedy answer from positive source records", () => {
  const matches = [
    {
      content:
        "Title: Game Night\nGenre: Comedy, mystery\nReview: I liked this comedy.",
    },
    {
      content:
        "Title: Arrival\nGenre: Science fiction\nReview: A thoughtful story.",
    },
  ];

  assert.equal(
    recoverGroundedLikedComedyAnswer(
      "Які комедії мені сподобалися?",
      matches,
      "У ваших записах немає інформації, щоб відповісти на це запитання."
    ),
    "Вам сподобалися: Game Night [1]."
  );
  assert.equal(
    recoverGroundedLikedComedyAnswer(
      "Який у мене улюблений колір?",
      matches,
      "У ваших записах немає інформації."
    ),
    null
  );
});
