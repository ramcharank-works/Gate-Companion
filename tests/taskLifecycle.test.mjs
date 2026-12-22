import test from "node:test";
import assert from "node:assert/strict";
import { transitionTask, taskMinutesUsed } from "../.test-build/domain/planning/taskLifecycle.js";

test("pending task can start", () => assert.equal(transitionTask("pending", "start"), "in_progress"));
test("in-progress task can pause and resume", () => {
  assert.equal(transitionTask("in_progress", "pause"), "paused");
  assert.equal(transitionTask("paused", "resume"), "in_progress");
});
test("partial work can be paused without marking the task complete", () => {
  assert.equal(transitionTask("in_progress", "pause"), "paused");
});
test("completed task can be reopened", () => assert.equal(transitionTask("completed", "reopen"), "pending"));
test("invalid transitions are rejected", () => assert.equal(transitionTask("cancelled", "start"), null));
test("cancelled tasks consume no time", () => assert.equal(taskMinutesUsed("cancelled", 60, 20), 0));
test("completed tasks use actual time when available", () => assert.equal(taskMinutesUsed("completed", 60, 38), 38));
