import test from "node:test";
import assert from "node:assert/strict";
import { buildStudyDiagnosis } from "../.test-build/domain/learning/studyMentor.js";

const topics = [
  { id: "os", name: "Operating Systems", subjectName: "CS", status: "learning", confidence: 2 },
  { id: "db", name: "Databases", subjectName: "CS", status: "not_started", confidence: null },
  { id: "algo", name: "Algorithms", subjectName: "CS", status: "completed", confidence: 4 },
];
const base = { today: "2026-12-28", dailyMinutes: 60, topics, attempts: [], revisions: [], tasks: [] };

test("repeated incorrect checked answers create a weak-topic signal with sample size", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [
    { topicId: "os", isCorrect: false, answeredAt: "2026-12-28" },
    { topicId: "os", isCorrect: true, answeredAt: "2026-12-27" },
    { topicId: "os", isCorrect: false, answeredAt: "2026-12-26" },
  ] });
  assert.equal(result.weakTopics.length, 1);
  assert.equal(result.weakTopics[0].attempts, 3);
  assert.equal(result.weakTopics[0].accuracy, 1 / 3);
});

test("one or two incorrect answers do not label a topic weak", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [
    { topicId: "os", isCorrect: false, answeredAt: "2026-12-28" },
    { topicId: "os", isCorrect: false, answeredAt: "2026-12-27" },
  ] });
  assert.equal(result.weakTopics.length, 0);
});

test("due revision outranks weak practice evidence", () => {
  const result = buildStudyDiagnosis({ ...base,
    attempts: [{ topicId: "os", isCorrect: false, answeredAt: "2026-12-28" }, { topicId: "os", isCorrect: false, answeredAt: "2026-12-27" }, { topicId: "os", isCorrect: false, answeredAt: "2026-12-26" }],
    revisions: [{ topicId: "db", dueDate: "2026-12-20", reviewCount: 2 }],
  });
  assert.equal(result.nextActions[0].topic.id, "db");
});

test("existing active task prevents a duplicate recommendation for that topic today", () => {
  const result = buildStudyDiagnosis({ ...base,
    tasks: [{ topicId: "os", title: "Continue OS", scheduledDate: base.today, status: "pending", estimatedMinutes: 30 }],
  });
  assert.ok(result.plan.every(item => item.topicId !== "os"));
});

test("adaptive plan never exceeds the student's daily time budget", () => {
  for (const minutes of [0, 5, 15, 30, 60, 120, 600, 900]) {
    const result = buildStudyDiagnosis({ ...base, dailyMinutes: minutes });
    assert.ok(result.plan.reduce((sum, item) => sum + item.minutes, 0) <= Math.min(600, minutes));
  }
});

test("future revision does not count as due", () => {
  const result = buildStudyDiagnosis({ ...base, revisions: [{ topicId: "db", dueDate: "2026-12-29", reviewCount: 0 }] });
  assert.equal(result.dueTopics.length, 0);
});

test("completed topics are not treated as mastered", () => {
  const result = buildStudyDiagnosis({ ...base, topics: [topics[2]] });
  assert.match(result.nextActions[0].reason, /retrieval check/);
});

test("orphan attempts outside the current syllabus are ignored", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [{ topicId: "removed", isCorrect: false, answeredAt: "2026-12-28" }] });
  assert.equal(result.checkedAnswers, 0);
});
