export const FOCUS_SESSION_SECONDS = 25 * 60;

/**
 * Returns elapsed focus seconds using the wall clock for the currently active
 * segment. This avoids losing time when browser timer callbacks are throttled
 * while the tab remains visible.
 */
export function getElapsedFocusSeconds(
  completedSeconds: number,
  activeSegmentStartedAt: string | null,
  now = Date.now(),
): number {
  const completed = Math.max(0, Math.floor(completedSeconds));
  if (!activeSegmentStartedAt) return completed;
  const startedAt = Date.parse(activeSegmentStartedAt);
  if (!Number.isFinite(startedAt)) return completed;
  const active = Math.max(0, Math.floor((now - startedAt) / 1000));
  return completed + active;
}

export function getRemainingFocusSeconds(
  completedSeconds: number,
  activeSegmentStartedAt: string | null,
  now = Date.now(),
): number {
  return Math.max(0, FOCUS_SESSION_SECONDS - getElapsedFocusSeconds(completedSeconds, activeSegmentStartedAt, now));
}

/** Database study-session duration is stored in whole minutes; never round up. */
export function getRecordableFocusMinutes(
  completedSeconds: number,
  activeSegmentStartedAt: string | null,
  now = Date.now(),
): number {
  return Math.floor(getElapsedFocusSeconds(completedSeconds, activeSegmentStartedAt, now) / 60);
}
