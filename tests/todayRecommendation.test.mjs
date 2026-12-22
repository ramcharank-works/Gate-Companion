import test from "node:test";
import assert from "node:assert/strict";
import { recommendToday } from "../.test-build/domain/learning/todayRecommendation.js";

const topic = (id, status) => ({ id, name: id, subjectName: "CS", status });
const base = {
  today: "2026-12-22",
  dailyAvailableMinutes: 60,
  topics: [topic("active", "learning"), topic("new", "not_started")],
  tasks: [],
  revisions: [],
};

test("student's pending task takes priority over generated suggestions", () => {
  const result = recommendToday({
    ...base,
    tasks: [{ id: "task-1", title: "College assignment", topicId: null, scheduledDate: base.today, estimatedMinutes: 40, status: "pending" }],
    revisions: [{ id: "revision-1", topicId: "active", dueAt: "2026-12-20T09:00:00Z" }],
  });
  assert.equal(result.kind, "planned-task");
  assert.equal(result.taskId, "task-1");
});

test("due revision is recommended before new or continuing coverage", () => {
  const result = recommendToday({
    ...base,
    revisions: [{ id: "revision-1", topicId: "new", dueAt: "2026-12-22T09:00:00Z" }],
  });
  assert.equal(result.kind, "revision");
  assert.equal(result.topic.id, "new");
});

test("active topic is continued before starting another topic", () => {
  const result = recommendToday(base);
  assert.equal(result.kind, "continue-topic");
  assert.equal(result.topic.id, "active");
});

test("a new topic is suggested when no topic is active", () => {
  const result = recommendToday({ ...base, topics: [topic("new", "not_started")] });
  assert.equal(result.kind, "start-topic");
  assert.equal(result.topic.id, "new");
});

test("no topic marked unstarted or learning leads to practice, not fake mastery", () => {
  const result = recommendToday({ ...base, topics: [topic("done", "completed")] });
  assert.equal(result.kind, "practice");
  assert.match(result.reason, /not proof of mastery/);
});

test("recommendation duration never exceeds the available time", () => {
  const result = recommendToday({ ...base, dailyAvailableMinutes: 8 });
  assert.equal(result.durationMinutes, 8);
});

test("future revision is not treated as due today", () => {
  const result = recommendToday({
    ...base,
    revisions: [{ id: "future", topicId: "active", dueAt: "2026-12-23T09:00:00Z" }],
  });
  assert.equal(result.kind, "continue-topic");
});

test("revision entries without a topic in the active syllabus are ignored", () => {
  const result = recommendToday({
    ...base,
    topics: [],
    revisions: [{ id: "orphan", topicId: "removed-topic", dueAt: "2026-12-20T09:00:00Z" }],
  });
  assert.equal(result.kind, "practice");
});

test("revision due dates use the student's timezone rather than the UTC date", () => {
  const result = recommendToday({
    ...base,
    timezone: "Asia/Kolkata",
    revisions: [{ id: "late-utc", topicId: "active", dueAt: "2026-12-22T22:00:00Z" }],
  });
  assert.equal(result.kind, "continue-topic");
});

test("in-progress work is surfaced before starting another task", () => {
  const result = recommendToday({
    ...base,
    tasks: [{ id: "active-task", title: "Continue DBMS", topicId: "active", scheduledDate: base.today, estimatedMinutes: 40, status: "in_progress" }],
  });
  assert.equal(result.kind, "planned-task");
  assert.equal(result.taskStatus, "in_progress");
});

test("pinned student tasks take priority over other pending tasks", () => {
  const result = recommendToday({
    ...base,
    tasks: [
      { id: "ordinary", title: "Ordinary", topicId: null, scheduledDate: base.today, estimatedMinutes: 20, status: "pending" },
      { id: "pinned", title: "Pinned commitment", topicId: null, scheduledDate: base.today, estimatedMinutes: 20, status: "pending", isPinned: true },
    ],
  });
  assert.equal(result.kind, "planned-task");
  assert.equal(result.taskId, "pinned");
});

test("a skipped topic can be swapped for the next suitable topic", () => {
  const result = recommendToday({ ...base, excludedTopicIds: ["active"] });
  assert.equal(result.kind, "start-topic");
  assert.equal(result.topic.id, "new");
});

test("recent weak assessment evidence is surfaced before ordinary new learning", () => {
  const result = recommendToday({
    ...base,
    weakTopicIds: ["new"],
  });
  assert.equal(result.kind, "review-weak-topic");
  assert.equal(result.topic.id, "new");
});

test("low self-reported confidence prompts a short revisit without claiming mastery", () => {
  const result = recommendToday({
    ...base,
    topics: [
      { id: "active", name: "Active topic", subjectName: "Algorithms", status: "learning", confidence: 2 },
      { id: "new", name: "New topic", subjectName: "Algorithms", status: "not_started", confidence: null },
    ],
  });
  assert.equal(result.kind, "review-confidence");
  assert.equal(result.topic.id, "active");
});

test("uncompleted source-backed foundations are recommended before a new topic", () => {
  const result = recommendToday({
    ...base,
    topics: [
      { id: "foundation", name: "Programming in C", subjectName: "Programming", status: "not_started" },
      { id: "target", name: "Processes", subjectName: "Operating Systems", status: "learning" },
    ],
    prerequisites: [{ topicId: "target", prerequisiteTopicId: "foundation", relationshipType: "strong" }],
  });
  assert.equal(result.kind, "prerequisite");
  assert.equal(result.topic.id, "foundation");
  assert.equal(result.targetTopic.id, "target");
  assert.match(result.reason, /not a blocker/);
});

test("a completed prerequisite does not delay the next topic", () => {
  const result = recommendToday({
    ...base,
    topics: [
      { id: "foundation", name: "Programming in C", subjectName: "Programming", status: "completed" },
      { id: "target", name: "Processes", subjectName: "Operating Systems", status: "not_started" },
    ],
    prerequisites: [{ topicId: "target", prerequisiteTopicId: "foundation", relationshipType: "strong" }],
  });
  assert.equal(result.kind, "start-topic");
  assert.equal(result.topic.id, "target");
});

test("strong foundations are recommended before optional foundations", () => {
  const result = recommendToday({
    ...base,
    topics: [
      { id: "optional", name: "Optional", subjectName: "CS", status: "not_started" },
      { id: "strong", name: "Strong", subjectName: "CS", status: "not_started" },
      { id: "target", name: "Target", subjectName: "CS", status: "learning" },
    ],
    prerequisites: [
      { topicId: "target", prerequisiteTopicId: "optional", relationshipType: "recommended" },
      { topicId: "target", prerequisiteTopicId: "strong", relationshipType: "strong" },
    ],
  });
  assert.equal(result.kind, "prerequisite");
  assert.equal(result.topic.id, "strong");
});
