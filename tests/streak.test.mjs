import test from "node:test";
import assert from "node:assert/strict";
import { getStreakMessage, getStreakSummary, STREAK_REWARDS } from "../.test-build/domain/learning/streak.js";

const row = activity_date => ({ activity_date, study_minutes: 0, practice_answers: 1, revision_reviews: 0 });

test("counts consecutive active days ending today", () => {
  const result = getStreakSummary([row("2026-12-27"), row("2026-12-28"), row("2026-12-29")], "2026-12-29");
  assert.equal(result.currentStreak, 3);
  assert.equal(result.bestStreak, 3);
  assert.equal(result.todayActive, true);
});

test("keeps yesterday's streak alive until today is over", () => {
  const result = getStreakSummary([row("2026-12-27"), row("2026-12-28")], "2026-12-29");
  assert.equal(result.currentStreak, 2);
  assert.equal(result.todayActive, false);
});

test("does not count a gap as a current streak but preserves personal best", () => {
  const result = getStreakSummary([row("2026-12-20"), row("2026-12-21"), row("2026-12-24")], "2026-12-29");
  assert.equal(result.currentStreak, 0);
  assert.equal(result.bestStreak, 2);
});

test("does not double-count duplicate activity rows on the same date", () => {
  const result = getStreakSummary([row("2026-12-29"), row("2026-12-29")], "2026-12-29");
  assert.equal(result.totalActiveDays, 1);
  assert.equal(result.currentStreak, 1);
});

test("milestones are ordered and gift rewards are earned from personal best", () => {
  assert.deepEqual(STREAK_REWARDS.map(item => item.days), [3, 7, 14, 30, 50, 100]);
  const result = getStreakSummary([row("2026-12-23"), row("2026-12-24"), row("2026-12-25"), row("2026-12-26"), row("2026-12-27"), row("2026-12-28"), row("2026-12-29")], "2026-12-29");
  assert.equal(result.bestStreak, 7);
});

test("encourages a fresh start without shaming after a gap", () => {
  const result = getStreakSummary([row("2026-12-20"), row("2026-12-21")], "2026-12-29");
  assert.match(getStreakMessage(result).title, /gap doesn't erase/);
});
