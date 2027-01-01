export type StudyConsistencyDay = {
  activity_date: string;
  study_minutes: number;
  goal_minutes: number;
  goal_met: boolean;
  tracking_start_date: string;
  current_goal_minutes: number;
};

export type LegacyActivityDay = {
  activity_date: string;
  study_minutes: number;
  practice_answers: number;
  revision_reviews: number;
};

export type ConsistencyChallenge = {
  id: string;
  duration_days: number;
  start_date: string;
  status: "active" | "completed" | "missed";
  completed_at: string | null;
  created_at: string;
};

export type StudyConsistencySummary = {
  currentStreak: number;
  bestStreak: number;
  totalQualifyingDays: number;
  todayMinutes: number;
  todayGoalMinutes: number;
  todayQualifies: boolean;
  remainingMinutes: number;
  qualifyingDates: Set<string>;
};

export const CONSISTENCY_CHALLENGE_OPTIONS = [
  { days: 7, title: "Habit Starter", message: "A week of keeping a promise to your preparation." },
  { days: 10, title: "Consistency Builder", message: "Ten consecutive days of showing up for your goal." },
  { days: 30, title: "Dedicated Learner", message: "A month of building a routine that can last." },
  { days: 50, title: "Focused Achiever", message: "Fifty days of steady, intentional preparation." },
  { days: 100, title: "Preparation Champion", message: "One hundred consecutive days of sustainable effort." },
] as const;

export function shiftStudyDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function getStudyConsistencySummary(
  rows: StudyConsistencyDay[],
  today: string,
  fallbackGoalMinutes: number,
): StudyConsistencySummary {
  const byDate = new Map(rows.map(row => [row.activity_date, row]));
  const qualifyingDates = new Set(rows.filter(row => row.goal_met).map(row => row.activity_date));
  let bestStreak = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of [...qualifyingDates].sort()) {
    run = previous && shiftStudyDate(previous, 1) === date ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = date;
  }

  const yesterday = shiftStudyDate(today, -1);
  let cursor = qualifyingDates.has(today) ? today : yesterday;
  let currentStreak = 0;
  while (qualifyingDates.has(cursor)) {
    currentStreak += 1;
    cursor = shiftStudyDate(cursor, -1);
  }

  const todayRow = byDate.get(today);
  const todayMinutes = todayRow?.study_minutes ?? 0;
  const todayGoalMinutes = todayRow?.goal_minutes ?? fallbackGoalMinutes;
  return {
    currentStreak,
    bestStreak,
    totalQualifyingDays: qualifyingDates.size,
    todayMinutes,
    todayGoalMinutes,
    todayQualifies: qualifyingDates.has(today),
    remainingMinutes: Math.max(0, todayGoalMinutes - todayMinutes),
    qualifyingDates,
  };
}

export function getLegacyBestStreak(rows: LegacyActivityDay[], trackingStartDate: string): number {
  const dates = new Set(rows.filter(row => row.activity_date < trackingStartDate).map(row => row.activity_date));
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of [...dates].sort()) {
    run = previous && shiftStudyDate(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

export function getChallengeProgress(
  challenge: ConsistencyChallenge,
  rows: StudyConsistencyDay[],
  today: string,
): { completedDays: number; totalDays: number; missed: boolean; completed: boolean } {
  const byDate = new Map(rows.map(row => [row.activity_date, row.goal_met]));
  let completedDays = 0;
  let missed = false;
  for (let index = 0; index < challenge.duration_days; index += 1) {
    const date = shiftStudyDate(challenge.start_date, index);
    if (date > today) break;
    const met = byDate.get(date) === true;
    if (met) completedDays += 1;
    else if (date < today) missed = true;
  }
  return {
    completedDays,
    totalDays: challenge.duration_days,
    missed: challenge.status === "missed" || missed,
    completed: challenge.status === "completed" || completedDays === challenge.duration_days,
  };
}

export function getConsistencyEncouragement(summary: StudyConsistencySummary): { title: string; message: string } {
  if (summary.todayQualifies) {
    return {
      title: "Daily goal completed. You did what you planned. ✨",
      message: summary.currentStreak > 1
        ? summary.currentStreak.toString() + " consecutive study days. Keep building a routine you can sustain."
        : "One completed goal is a meaningful step. Let the rest of your day be yours.",
    };
  }
  if (summary.todayMinutes > 0) {
    return {
      title: "You're making progress today. 🌱",
      message: summary.remainingMinutes + " more minutes to reach today's study goal. Take it at a pace that works.",
    };
  }
  if (summary.currentStreak > 0) {
    return {
      title: "Your next study day starts with one manageable step.",
      message: "Your recent consistency is still here. Choose a realistic session when you're ready.",
    };
  }
  if (summary.bestStreak > 0) {
    return {
      title: "A missed day doesn't erase what you've built. 💚",
      message: "Your previous qualifying days and completed challenges remain part of your history. Begin again when it fits.",
    };
  }
  return {
    title: "Build a routine that fits your real life. 🌱",
    message: "Start with today's goal. Consistency grows from repeatable days, not perfect ones.",
  };
}
