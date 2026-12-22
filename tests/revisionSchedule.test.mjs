import test from "node:test";
import assert from "node:assert/strict";
import { nextRevisionInterval, nextRevisionDueAt } from "../.test-build/domain/revision/revisionSchedule.js";

test("again schedules a quick retry", () => assert.equal(nextRevisionInterval(8, "again"), 1));
test("hard grows the interval conservatively", () => assert.equal(nextRevisionInterval(5, "hard"), 6));
test("good doubles the interval with a two-day minimum", () => assert.equal(nextRevisionInterval(1, "good"), 2));
test("easy grows the interval with a three-day minimum", () => assert.equal(nextRevisionInterval(1, "easy"), 3));
test("invalid interval is normalised before interval growth", () => assert.equal(nextRevisionInterval(0, "hard"), 2));
test("next due time is based on the review timestamp", () => {
  assert.equal(nextRevisionDueAt(new Date("2026-12-22T10:00:00Z"), 2).toISOString(), "2026-12-24T10:00:00.000Z");
});
