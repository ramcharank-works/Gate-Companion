export type ReviewQuality = "again" | "hard" | "good" | "easy";

export function nextRevisionInterval(currentIntervalDays: number, quality: ReviewQuality): number {
  const current = Math.max(1, Math.floor(currentIntervalDays));
  switch (quality) {
    case "again": return 1;
    case "hard": return Math.max(1, Math.ceil(current * 1.2));
    case "good": return Math.max(2, current * 2);
    case "easy": return Math.max(3, Math.ceil(current * 2.5));
  }
}

export function nextRevisionDueAt(reviewedAt: Date, intervalDays: number): Date {
  const next = new Date(reviewedAt);
  next.setTime(next.getTime() + Math.max(1, Math.floor(intervalDays)) * 24 * 60 * 60 * 1000);
  return next;
}
