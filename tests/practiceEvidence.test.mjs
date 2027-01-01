import test from "node:test";
import assert from "node:assert/strict";
import { findWeakTopicIds } from "../.test-build/domain/practice/practiceEvidence.js";

test("weak-topic evidence counts distinct questions, not repeated attempts", () => {
  const attempts = [
    { questionId: "q1", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T10:00:00Z" },
    { questionId: "q1", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T11:00:00Z" },
    { questionId: "q1", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T12:00:00Z" },
  ];
  assert.deepEqual(findWeakTopicIds(attempts), []);
});

test("weak-topic evidence requires three unique questions and two latest incorrect answers", () => {
  const attempts = [
    { questionId: "q1", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T10:00:00Z" },
    { questionId: "q2", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T10:00:00Z" },
    { questionId: "q3", topicId: "t1", isCorrect: true, answeredAt: "2026-12-29T10:00:00Z" },
  ];
  assert.deepEqual(findWeakTopicIds(attempts), ["t1"]);
});

test("a later correct answer replaces the earlier incorrect evidence for that question", () => {
  const attempts = [
    { questionId: "q1", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T10:00:00Z" },
    { questionId: "q1", topicId: "t1", isCorrect: true, answeredAt: "2026-12-29T11:00:00Z" },
    { questionId: "q2", topicId: "t1", isCorrect: false, answeredAt: "2026-12-29T10:00:00Z" },
    { questionId: "q3", topicId: "t1", isCorrect: true, answeredAt: "2026-12-29T10:00:00Z" },
  ];
  assert.deepEqual(findWeakTopicIds(attempts), []);
});
