import test from "node:test";
import assert from "node:assert/strict";
import { buildStudyDiagnosis } from "../.test-build/domain/learning/studyMentor.js";
const topics = [
  { id: "os", name: "Operating Systems", subjectName: "CS", status: "learning", confidence: 2 },
  { id: "db", name: "Databases", subjectName: "CS", status: "not_started", confidence: null },
  { id: "algo", name: "Algorithms", subjectName: "CS", status: "completed", confidence: 4 },
];
const base = { today: "2026-12-28", dailyMinutes: 60, topics, attempts: [], revisions: [], tasks: [], prerequisites: [] };
const attempt = (questionId, topicId, isCorrect, answeredAt) => ({ questionId, topicId, isCorrect, answeredAt });
const revision = (topicId, dueDate, status = "scheduled") => ({ topicId, dueDate, reviewCount: 2, status });

test("weak-topic signal uses unique checked questions and reports sample size", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [attempt("q1","os",false,"2026-12-28"),attempt("q2","os",true,"2026-12-27"),attempt("q3","os",false,"2026-12-26")] });
  assert.equal(result.weakTopics.length, 1);
  assert.equal(result.weakTopics[0].attempts, 3);
  assert.equal(result.weakTopics[0].accuracy, 1 / 3);
});
test("repeat attempts on one question count only its latest answer", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [attempt("q1","os",true,"2026-12-28"),attempt("q1","os",false,"2026-12-27"),attempt("q2","os",false,"2026-12-26"),attempt("q3","os",true,"2026-12-25")] });
  assert.equal(result.checkedAnswers, 3);
  assert.equal(result.weakTopics.length, 0);
});
test("one or two unique incorrect answers do not label a topic weak", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [attempt("q1","os",false,"2026-12-28"),attempt("q2","os",false,"2026-12-27")] });
  assert.equal(result.weakTopics.length, 0);
});
test("due scheduled revision outranks weak practice evidence", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [attempt("q1","os",false,"2026-12-28"),attempt("q2","os",false,"2026-12-27"),attempt("q3","os",false,"2026-12-26")], revisions: [revision("db","2026-12-20")] });
  assert.equal(result.nextActions[0].topic.id, "db");
});
test("completed revision items are not treated as due", () => {
  const result = buildStudyDiagnosis({ ...base, revisions: [revision("db","2026-12-20","completed")] });
  assert.equal(result.dueTopics.length, 0);
});
test("existing same-day task prevents a duplicate recommendation", () => {
  const result = buildStudyDiagnosis({ ...base, tasks: [{ topicId: "os", title: "Continue OS", scheduledDate: base.today, status: "pending", estimatedMinutes: 30, actualMinutes: 0 }] });
  assert.ok(result.plan.every(item => item.topicId !== "os"));
});
test("pending task commitments reduce available study time", () => {
  const result = buildStudyDiagnosis({ ...base, tasks: [{ topicId: null, title: "College work", scheduledDate: base.today, status: "pending", estimatedMinutes: 30, actualMinutes: 0 }] });
  assert.equal(result.availableMinutes, 30);
  assert.ok(result.plan.reduce((sum, item) => sum + item.minutes, 0) <= 30);
});
test("completed tasks use actual time when calculating remaining daily budget", () => {
  const result = buildStudyDiagnosis({ ...base, tasks: [{ topicId: null, title: "Completed work", scheduledDate: base.today, status: "completed", estimatedMinutes: 50, actualMinutes: 35 }] });
  assert.equal(result.availableMinutes, 25);
});
test("adaptive plan never exceeds daily time remaining after commitments", () => {
  for (const minutes of [0,5,15,30,60,120,600,900]) {
    const result = buildStudyDiagnosis({ ...base, dailyMinutes: minutes });
    assert.ok(result.plan.reduce((sum,item)=>sum+item.minutes,0) <= Math.min(600,minutes));
  }
});
test("future revisions do not count as due", () => {
  const result = buildStudyDiagnosis({ ...base, revisions: [revision("db","2026-12-29")] });
  assert.equal(result.dueTopics.length, 0);
});
test("completed topics are not treated as mastered", () => {
  const result = buildStudyDiagnosis({ ...base, topics: [topics[2]] });
  assert.match(result.nextActions[0].reason, /retrieval check/);
});
test("reviewed strong prerequisites are recommended before a target topic", () => {
  const result = buildStudyDiagnosis({ ...base, topics: [
    { id: "foundation", name: "C Programming", subjectName: "Programming", status: "not_started", confidence: null },
    { id: "target", name: "Operating Systems", subjectName: "CS", status: "learning", confidence: null },
  ], prerequisites: [{ topicId: "target", prerequisiteTopicId: "foundation", relationshipType: "strong" }] });
  assert.equal(result.nextActions[0].topic.id, "foundation");
  assert.equal(result.nextActions[0].foundation, true);
});
test("completed prerequisites do not delay the target", () => {
  const result = buildStudyDiagnosis({ ...base, topics: [
    { id: "foundation", name: "C Programming", subjectName: "Programming", status: "completed", confidence: null },
    { id: "target", name: "Operating Systems", subjectName: "CS", status: "learning", confidence: null },
  ], prerequisites: [{ topicId: "target", prerequisiteTopicId: "foundation", relationshipType: "strong" }] });
  assert.equal(result.nextActions[0].topic.id, "target");
});
test("orphan attempts outside the current syllabus are ignored", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [attempt("q1","removed",false,"2026-12-28")] });
  assert.equal(result.checkedAnswers, 0);
});

test("one suggested study session never exceeds 60 minutes", () => {
  const result = buildStudyDiagnosis({ ...base, dailyMinutes: 600 });
  assert.ok(result.plan.every(item => item.minutes <= 60));
});


test("planner keeps a flexible buffer instead of consuming the full 30-minute budget", () => {
  const result = buildStudyDiagnosis({ ...base, dailyMinutes: 30 });
  const planned = result.plan.reduce((sum, item) => sum + item.minutes, 0);
  assert.equal(result.availableMinutes, 30);
  assert.equal(result.bufferMinutes, 5);
  assert.equal(planned, 25);
  assert.equal(result.remainingMinutes, 5);
});

test("question-level evidence matches the latest answer counted for each question", () => {
  const result = buildStudyDiagnosis({ ...base, attempts: [
    attempt("q1","os",false,"2026-12-28T10:00:00Z"),
    attempt("q1","os",true,"2026-12-28T11:00:00Z"),
    attempt("q2","os",false,"2026-12-27T10:00:00Z"),
    attempt("q3","os",false,"2026-12-26T10:00:00Z"),
  ] });
  assert.equal(result.weakTopics.length, 1);
  assert.equal(result.weakTopics[0].questionEvidence.length, 3);
  assert.equal(result.weakTopics[0].questionEvidence[0].questionId, "q1");
  assert.equal(result.weakTopics[0].questionEvidence[0].isCorrect, true);
});
