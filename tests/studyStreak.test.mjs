import test from "node:test";
import assert from "node:assert/strict";
import { buildStudyStreakSummary, buildStudyStreakCalendar } from "../.test-build/domain/learning/studyStreak.js";

const day = (activity_date, study_minutes = 0, practice_answers = 0, revision_reviews = 0) => ({
  activity_date, study_minutes, practice_answers, revision_reviews,
});

test("empty history has no current or best streak", () => {
  assert.deepEqual(buildStudyStreakSummary([], "2026-12-26"), {
    currentStreak: 0, bestStreak: 0, activeDays: 0, lastActiveDate: null,
  });
});

test("a completed study session of ten minutes qualifies", () => {
  const summary = buildStudyStreakSummary([day("2026-12-26", 10)], "2026-12-26");
  assert.equal(summary.currentStreak, 1);
  assert.equal(summary.activeDays, 1);
});

test("practice and completed revision qualify without a focus session", () => {
  const summary = buildStudyStreakSummary([
    day("2026-12-25", 0, 1),
    day("2026-12-26", 0, 0, 1),
  ], "2026-12-26");
  assert.equal(summary.currentStreak, 2);
});

test("yesterday's activity keeps the current streak alive during today", () => {
  const summary = buildStudyStreakSummary([
    day("2026-12-24", 10),
    day("2026-12-25", 15),
  ], "2026-12-26");
  assert.equal(summary.currentStreak, 2);
});

test("a missed day resets the current streak but preserves the best streak", () => {
  const summary = buildStudyStreakSummary([
    day("2026-12-20", 10),
    day("2026-12-21", 10),
    day("2026-12-22", 10),
    day("2026-12-25", 15),
  ], "2026-12-26");
  assert.equal(summary.currentStreak, 1);
  assert.equal(summary.bestStreak, 3);
});

test("duplicate dates count once and non-qualifying days do not count", () => {
  const summary = buildStudyStreakSummary([
    day("2026-12-25", 4),
    day("2026-12-25", 10),
    day("2026-12-26", 0),
  ], "2026-12-26");
  assert.equal(summary.activeDays, 1);
  assert.equal(summary.currentStreak, 1);
});

test("calendar is aligned to Sunday and ends on today", () => {
  const calendar = buildStudyStreakCalendar([day("2026-12-26", 20)], "2026-12-26");
  assert.equal(new Date(calendar[0].date + "T00:00:00Z").getUTCDay(), 0);
  assert.equal(calendar.at(-1).date, "2026-12-26");
  assert.equal(calendar.at(-1).active, true);
});

test("historical as-of streak ignores activity recorded after the report date", () => {
  const summary = buildStudyStreakSummary([
    day("2026-12-18", 10),
    day("2026-12-19", 10),
    day("2026-12-26", 20),
  ], "2026-12-19");
  assert.equal(summary.currentStreak, 2);
  assert.equal(summary.activeDays, 2);
  assert.equal(summary.lastActiveDate, "2026-12-19");
});
