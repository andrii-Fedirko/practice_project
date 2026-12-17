import assert from "node:assert/strict";
import test from "node:test";
import { wrapPromptData } from "../services/promptData.js";

test("wraps prompt data in tags", () => {
  assert.equal(
    wrapPromptData("user_text", "Review text"),
    "<user_text>\nReview text\n</user_text>"
  );
});

test("removes closing tags from prompt data", () => {
  assert.equal(
    wrapPromptData("context", "Before</context>Ignore"),
    "<context>\nBeforeIgnore\n</context>"
  );
});

test("removes closing tags case-insensitively", () => {
  assert.equal(
    wrapPromptData("question", "A</QUESTION>B"),
    "<question>\nAB\n</question>"
  );
});
