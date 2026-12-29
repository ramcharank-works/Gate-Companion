export type StreakActivityDay = {
  activity_date: string;
  study_minutes: number;
  practice_answers: number;
  revision_reviews: number;
};

export type StreakSummary = {
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  todayActive: boolean;
  yesterdayActive: boolean;
  activeDates: Set<string>;
};

export const STREAK_REWARDS = [
  { days: 3, title: "The First Spark", gift: "A little pocket of momentum", message: "Three days of showing up. You have started building a rhythm." },
  { days: 7, title: "One-Week Wonder", gift: "A week of well-earned appreciation", message: "A full week of effort. That consistency deserves a proper little celebration." },
  { days: 14, title: "The Steady Builder", gift: "A badge for quiet consistency", message: "Two weeks of returning to your goals. Small steps are adding up." },
  { days: 30, title: "The Month Maker", gift: "A golden month badge", message: "Thirty days of making room for learning. That is a lovely achievement." },
  { days: 50, title: "The Long-Game Legend", gift: "A special long-game badge", message: "Fifty active days. You kept choosing progress, one day at a time." },
  { days: 100, title: "The Century Club", gift: "The 100-day collector badge", message: "One hundred active days. A remarkable milestone built from ordinary sessions." },
] as const;

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function getStreakSummary(rows: StreakActivityDay[], today: string): StreakSummary {
  const activeDates = new Set(rows.map(row => row.activity_date));
  let bestStreak = 0;
  let run = 0;
  const sorted = [...activeDates].sort();
  let previous: string | null = null;
  for (const date of sorted) {
    run = previous && shiftDate(previous, 1) === date ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = date;
  }

  const yesterday = shiftDate(today, -1);
  let currentStreak = 0;
  let cursor = activeDates.has(today) ? today : yesterday;
  if (activeDates.has(cursor)) {
    while (activeDates.has(cursor)) {
      currentStreak += 1;
      cursor = shiftDate(cursor, -1);
    }
  }

  return {
    currentStreak,
    bestStreak,
    totalActiveDays: activeDates.size,
    todayActive: activeDates.has(today),
    yesterdayActive: activeDates.has(yesterday),
    activeDates,
  };
}

export function getStreakMessage(summary: StreakSummary): { title: string; message: string } {
  if (summary.todayActive) {
    return {
      title: "You showed up today. That counts. ✨",
      message: summary.currentStreak > 1
        ? `Day ${summary.currentStreak} in your current rhythm. Keep it kind, keep it realistic.`
        : "A fresh day, a real effort, and a little progress. Nicely done.",
    };
  }
  if (summary.currentStreak > 0) {
    return {
      title: "Your next small win is waiting. 🌱",
      message: "A short focus session, one practice answer, or a revision can make today an active day.",
    };
  }
  if (summary.bestStreak > 0) {
    return {
      title: "A gap doesn't erase your progress. 💚",
      message: "Your previous milestones are still yours. Start again whenever it fits your day.",
    };
  }
  return {
    title: "Every good routine starts somewhere. 🌱",
    message: "Try one small focus session, one practice question, or one revision when you're ready.",
  };
}
