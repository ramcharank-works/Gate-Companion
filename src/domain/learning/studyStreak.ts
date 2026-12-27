export type StudyActivityDay = {
  activity_date: string;
  study_minutes: number;
  practice_answers: number;
  revision_reviews: number;
};

export type StudyStreakSummary = {
  currentStreak: number;
  bestStreak: number;
  activeDays: number;
  lastActiveDate: string | null;
};

const DAY_MS = 86_400_000;
const toUtcDay = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};
const fromUtcDay = (value: number) => new Date(value).toISOString().slice(0, 10);

export function isQualifyingStudyDay(day: StudyActivityDay): boolean {
  return day.study_minutes >= 10 || day.practice_answers > 0 || day.revision_reviews > 0;
}

export function buildStudyStreakSummary(
  activityDays: StudyActivityDay[],
  today: string,
): StudyStreakSummary {
  const activeDates = [...new Set(
    activityDays.filter((day) => isQualifyingStudyDay(day) && day.activity_date <= today).map((day) => day.activity_date),
  )].sort();

  if (activeDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0, activeDays: 0, lastActiveDate: null };
  }

  const active = new Set(activeDates);
  const todayValue = toUtcDay(today);
  const latestValue = toUtcDay(activeDates[activeDates.length - 1]);
  let currentStreak = 0;

  if (latestValue === todayValue || latestValue === todayValue - DAY_MS) {
    let cursor = latestValue;
    while (active.has(fromUtcDay(cursor))) {
      currentStreak += 1;
      cursor -= DAY_MS;
    }
  }

  let bestStreak = 0;
  let run = 0;
  let previousValue: number | null = null;
  for (const date of activeDates) {
    const value = toUtcDay(date);
    run = previousValue !== null && value === previousValue + DAY_MS ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previousValue = value;
  }

  return {
    currentStreak,
    bestStreak,
    activeDays: activeDates.length,
    lastActiveDate: activeDates[activeDates.length - 1],
  };
}

export function buildStudyStreakCalendar(
  activityDays: StudyActivityDay[],
  today: string,
): Array<StudyActivityDay & { date: string; active: boolean }> {
  const byDate = new Map(activityDays.map((day) => [day.activity_date, day]));
  const todayValue = toUtcDay(today);
  const firstValue = todayValue - 364 * DAY_MS;
  const firstWeekday = new Date(firstValue).getUTCDay();
  const calendarStart = firstValue - firstWeekday * DAY_MS;
  const days: Array<StudyActivityDay & { date: string; active: boolean }> = [];

  for (let value = calendarStart; value <= todayValue; value += DAY_MS) {
    const date = fromUtcDay(value);
    const source = byDate.get(date);
    const day: StudyActivityDay = source ?? {
      activity_date: date,
      study_minutes: 0,
      practice_answers: 0,
      revision_reviews: 0,
    };
    days.push({ ...day, date, active: isQualifyingStudyDay(day) });
  }
  return days;
}
