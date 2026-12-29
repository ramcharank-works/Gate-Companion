import test from "node:test";
import assert from "node:assert/strict";
import { buildPracticeReviewSets } from "../.test-build/domain/practice/practiceReviewSets.js";

const questions = [{ id: "q1" }, { id: "q2" }, { id: "q3" }, { id: "q4" }];
const attempts = [
  { question_id: "q1", is_correct: false, answered_at: "2026-12-20T10:00:00Z" },
  { question_id: "q1", is_correct: true, answered_at: "2026-12-21T10:00:00Z" },
  { question_id: "q2", is_correct: true, answered_at: "2026-12-21T11:00:00Z" },
  { question_id: "q3", is_correct: false, answered_at: "2026-12-21T12:00:00Z" },
  { question_id: "outside-current-set", is_correct: false, answered_at: "2026-12-21T13:00:00Z" },
];

test("mistake queue uses the latest answer for each question", () => {
  const sets = buildPracticeReviewSets(questions, attempts, []);
  assert.deepEqual(sets.incorrect.map(question => question.id), ["q3"]);
});

test("a later correct answer clears an earlier mistake", () => {
  const sets = buildPracticeReviewSets(questions, attempts, []);
  assert.equal(sets.incorrect.some(question => question.id === "q1"), false);
});

test("bookmarked set only contains available questions in source order", () => {
  const sets = buildPracticeReviewSets(questions, [], ["q4", "missing", "q2"]);
  assert.deepEqual(sets.bookmarked.map(question => question.id), ["q2", "q4"]);
});

test("all set preserves the full published question list", () => {
  const sets = buildPracticeReviewSets(questions, attempts, ["q2"]);
  assert.deepEqual(sets.all, questions);
});
