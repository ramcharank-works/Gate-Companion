import test from "node:test";
import assert from "node:assert/strict";
import {
  FOCUS_SESSION_SECONDS,
  getElapsedFocusSeconds,
  getRemainingFocusSeconds,
  getRecordableFocusMinutes,
} from "../.test-build/domain/learning/focusTimer.js";

test("focus elapsed time uses wall-clock time rather than interval callback count", () => {
  const start = "2026-12-28T10:00:00.000Z";
  assert.equal(getElapsedFocusSeconds(0, start, Date.parse(start) + 93_000), 93);
  assert.equal(getRemainingFocusSeconds(0, start, Date.parse(start) + 93_000), 1_407);
});

test("paused time is excluded when a new active segment has not started", () => {
  assert.equal(getElapsedFocusSeconds(420, null, Date.parse("2026-12-28T10:20:00.000Z")), 420);
  assert.equal(getRecordableFocusMinutes(420, null), 7);
});

test("resumed focus adds only the new active segment to prior elapsed time", () => {
  const resumed = "2026-12-28T10:30:00.000Z";
  assert.equal(getElapsedFocusSeconds(420, resumed, Date.parse(resumed) + 180_000), 600);
  assert.equal(getRecordableFocusMinutes(420, resumed, Date.parse(resumed) + 180_000), 10);
});

test("partial minutes are not rounded up into extra study time", () => {
  assert.equal(getRecordableFocusMinutes(0, "2026-12-28T10:00:00.000Z", Date.parse("2026-12-28T10:00:59.000Z")), 0);
  assert.equal(getRecordableFocusMinutes(0, "2026-12-28T10:00:00.000Z", Date.parse("2026-12-28T10:01:00.000Z")), 1);
});

test("focus countdown never goes below zero", () => {
  const start = "2026-12-28T10:00:00.000Z";
  assert.equal(getRemainingFocusSeconds(0, start, Date.parse(start) + 2_000_000), 0);
  assert.equal(getElapsedFocusSeconds(FOCUS_SESSION_SECONDS, null), FOCUS_SESSION_SECONDS);
});

test("invalid or future timestamps do not create negative elapsed time", () => {
  assert.equal(getElapsedFocusSeconds(15, "not-a-date", Date.now()), 15);
  const future = new Date(Date.now() + 60_000).toISOString();
  assert.equal(getElapsedFocusSeconds(15, future, Date.now()), 15);
});
