import test from "node:test";
import assert from "node:assert/strict";
import {
  getChallengeProgress,
  getConsistencyEncouragement,
  getLegacyBestStreak,
  getStudyConsistencySummary,
  shiftStudyDate,
  type ConsistencyChallenge,
  type StudyConsistencyDay,
  type LegacyActivityDay,
} from "../.test-build/domain/learning/streak.js";

const day = (activity_date: string, goal_met = true, study_minutes = 120, goal_minutes = 120): StudyConsistencyDay => ({
  activity_date, study_minutes, goal_minutes, goal_met,
  tracking_start_date: "2026-12-01", current_goal_minutes: 120,
});
const legacy = (activity_date: string): LegacyActivityDay => ({
  activity_date, study_minutes: 0, practice_answers: 1, revision_reviews: 0,
});
const challenge = (start_date: string, duration_days: number, status: "active" | "completed" | "missed" = "active"): ConsistencyChallenge => ({
  id: "challenge-1", duration_days, start_date, status, completed_at: null, created_at: start_date,
});

test("counts only qualifying goal days and deduplicates dates", () => {
  const result = getStudyConsistencySummary([
    day("2026-12-27"), day("2026-12-27"), day("2026-12-28"), day("2026-12-29", false, 90),
  ], "2026-12-29", 120);
  assert.equal(result.currentStreak, 2);
  assert.equal(result.bestStreak, 2);
  assert.equal(result.totalQualifyingDays, 2);
  assert.equal(result.todayMinutes, 90);
  assert.equal(result.remainingMinutes, 30);
});

test("keeps yesterday's streak alive during the current unfinished day", () => {
  const result = getStudyConsistencySummary([day("2026-12-27"), day("2026-12-28")], "2026-12-29", 120);
  assert.equal(result.currentStreak, 2);
  assert.equal(result.todayQualifies, false);
});

test("a missed previous day ends the current streak but preserves best", () => {
  const result = getStudyConsistencySummary([
    day("2026-12-20"), day("2026-12-21"), day("2026-12-24"),
  ], "2026-12-29", 120);
  assert.equal(result.currentStreak, 0);
  assert.equal(result.bestStreak, 2);
});

test("goal changes are read per day rather than rewriting prior goals", () => {
  const result = getStudyConsistencySummary([
    day("2026-12-28", true, 120, 120),
    day("2026-12-29", true, 90, 90),
  ], "2026-12-29", 90);
  assert.equal(result.todayGoalMinutes, 90);
  assert.equal(result.currentStreak, 2);
});

test("challenge progress is independent of the overall streak", () => {
  const result = getChallengeProgress(challenge("2026-12-27", 3), [
    day("2026-12-27"), day("2026-12-28"), day("2026-12-29"),
  ], "2026-12-29");
  assert.equal(result.completedDays, 3);
  assert.equal(result.completed, true);
  assert.equal(result.missed, false);
});

test("a missed challenge day ends the challenge without deleting qualifying days", () => {
  const result = getChallengeProgress(challenge("2026-12-27", 3), [
    day("2026-12-27"), day("2026-12-28", false, 40), day("2026-12-29"),
  ], "2026-12-29");
  assert.equal(result.completedDays, 2);
  assert.equal(result.missed, true);
  assert.equal(result.completed, false);
});

test("legacy activity remains separate and is not counted as goal streak", () => {
  const result = getLegacyBestStreak([
    legacy("2026-12-20"), legacy("2026-12-21"), legacy("2026-12-22"), legacy("2026-12-30"),
  ], "2026-12-29");
  assert.equal(result, 3);
});

test("calendar date shifting handles month and year boundaries", () => {
  assert.equal(shiftStudyDate("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftStudyDate("2027-01-01", -1), "2026-12-31");
});

test("encouragement recognises progress without guilt after a gap", () => {
  const result = getStudyConsistencySummary([day("2026-12-20"), day("2026-12-21")], "2026-12-29", 120);
  assert.match(getConsistencyEncouragement(result).title, /missed day doesn't erase/);
});
