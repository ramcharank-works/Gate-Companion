import test from "node:test";
import assert from "node:assert/strict";
import { buildSevenDayPlan } from "../.test-build/domain/planning/sevenDayPlan.js";

const base = {
  startDate: "2026-12-22",
  dailyAvailableMinutes: 60,
  topics: [
    { id: "new-1", name: "New topic", status: "not_started" },
    { id: "active-1", name: "Active topic", status: "learning" },
    { id: "done-1", name: "Completed topic", status: "completed" },
  ],
  revisions: [],
  existingTasks: [],
};

test("continues learning topics before starting new coverage", () => {
  const result = buildSevenDayPlan(base);
  assert.equal(result.find((task) => task.kind === "learning")?.topicId, "active-1");
});

test("existing commitments reduce the available daily time", () => {
  const result = buildSevenDayPlan({
    ...base,
    dailyAvailableMinutes: 60,
    existingTasks: [{ topicId: null, scheduledDate: base.startDate, estimatedMinutes: 45, status: "pending" }],
  });
  const todayMinutes = result.filter((task) => task.scheduledDate === base.startDate).reduce((sum, task) => sum + task.estimatedMinutes, 0);
  assert.ok(todayMinutes <= 15);
});

test("cancelled tasks do not consume the daily time budget", () => {
  const result = buildSevenDayPlan({
    ...base,
    existingTasks: [{ topicId: null, scheduledDate: base.startDate, estimatedMinutes: 60, status: "cancelled" }],
  });
  assert.ok(result.some((task) => task.scheduledDate === base.startDate));
});

test("due revisions are scheduled before new learning", () => {
  const result = buildSevenDayPlan({
    ...base,
    revisions: [{ id: "revision-1", topicId: "new-1", dueAt: "2026-12-21T09:00:00Z", status: "scheduled" }],
  });
  assert.equal(result[0].kind, "revision");
  assert.equal(result[0].topicId, "new-1");
});

test("topics are not duplicated within the generated week", () => {
  const result = buildSevenDayPlan(base);
  const topicIds = result.filter((task) => task.kind === "learning").map((task) => task.topicId);
  assert.equal(new Set(topicIds).size, topicIds.length);
});

test("completed topics and completed revisions are not scheduled", () => {
  const result = buildSevenDayPlan({
    ...base,
    topics: [{ id: "done-1", name: "Done", status: "completed" }],
    revisions: [{ id: "revision-1", topicId: "done-1", dueAt: "2026-12-20T09:00:00Z", status: "completed" }],
  });
  assert.deepEqual(result, []);
});

test("generated daily work never exceeds the available budget including commitments", () => {
  const result = buildSevenDayPlan({
    ...base,
    existingTasks: [{ topicId: null, scheduledDate: base.startDate, estimatedMinutes: 20, status: "pending" }],
  });
  for (let day = 0; day < 7; day += 1) {
    const date = new Date(Date.UTC(2026, 11, 22 + day)).toISOString().slice(0, 10);
    const generatedMinutes = result.filter((task) => task.scheduledDate === date).reduce((sum, task) => sum + task.estimatedMinutes, 0);
    const committedMinutes = base.existingTasks.filter((task) => task.scheduledDate === date && task.status !== "cancelled").reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);
    assert.ok(generatedMinutes + committedMinutes <= base.dailyAvailableMinutes);
  }
});

test("future local-day revisions are not pulled into the previous day", () => {
  const result = buildSevenDayPlan({
    ...base,
    timezone: "Asia/Kolkata",
    revisions: [{ id: "late-utc", topicId: "new-1", dueAt: "2026-12-22T22:00:00Z", status: "scheduled" }],
  });
  const review = result.find((task) => task.kind === "revision");
  assert.equal(review?.scheduledDate, "2026-12-23");
});

test("a due revision is still scheduled for a topic marked studied", () => {
  const result = buildSevenDayPlan({
    ...base,
    topics: [{ id: "done-1", name: "Studied topic", status: "completed" }],
    revisions: [{ id: "revision-done", topicId: "done-1", dueAt: "2026-12-21T09:00:00Z", status: "scheduled" }],
  });
  assert.equal(result[0]?.kind, "revision");
  assert.equal(result[0]?.topicId, "done-1");
});

test("completed work consumes its actual time, not only the estimate", () => {
  const result = buildSevenDayPlan({
    ...base,
    existingTasks: [{ topicId: null, scheduledDate: base.startDate, estimatedMinutes: 10, actualMinutes: 55, status: "completed" }],
  });
  assert.equal(result.some((task) => task.scheduledDate === base.startDate), false);
});

test("every generated task has a stable idempotency key and an explanation", () => {
  const result = buildSevenDayPlan(base);
  assert.ok(result.every((task) => task.generationKey.length > 0 && task.recommendationReason.length > 0));
  assert.equal(new Set(result.map((task) => task.generationKey)).size, result.length);
});

test("reviewed prerequisite foundations are scheduled before their target topic", () => {
  const result = buildSevenDayPlan({
    ...base,
    topics: [
      { id: "target", name: "Operating Systems", status: "not_started" },
      { id: "foundation", name: "Programming in C", status: "not_started" },
    ],
    prerequisites: [{ topicId: "target", prerequisiteTopicId: "foundation", relationshipType: "strong" }],
  });
  assert.equal(result.find((task) => task.kind === "learning")?.topicId, "foundation");
});

test("strong foundations are scheduled before recommended foundations", () => {
  const result = buildSevenDayPlan({
    ...base,
    topics: [
      { id: "target", name: "Operating Systems", status: "not_started" },
      { id: "optional", name: "Optional foundation", status: "not_started" },
      { id: "strong", name: "Strong foundation", status: "not_started" },
    ],
    prerequisites: [
      { topicId: "target", prerequisiteTopicId: "optional", relationshipType: "recommended" },
      { topicId: "target", prerequisiteTopicId: "strong", relationshipType: "strong" },
    ],
  });
  assert.equal(result.find((task) => task.kind === "learning")?.topicId, "strong");
});
