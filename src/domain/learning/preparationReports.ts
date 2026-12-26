export type ReportSession = { started_at: string; duration_minutes: number; status: string; topic_id: string | null };
export type ReportAttempt = { answered_at: string; is_correct: boolean; assessment_questions?: { topic_id: string; subtopic_id?: string | null } | { topic_id: string; subtopic_id?: string | null }[] | null };
export type ReportRevision = { reviewed_at: string; topic_id: string };
export type ReportTopicProgress = { topic_id: string; status: "not_started" | "learning" | "completed"; updated_at: string };
export type ReportTopic = { id: string; name: string; subjectId: string };
export type ReportSubject = { id: string; name: string };

export type ReportPeriod = { start: string; end: string };
export function localDateKey(instant: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
}
export function addDays(date: string, amount: number): string {
  const [y,m,d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + amount)).toISOString().slice(0, 10);
}
export function periodStartIso(date: string, timezone: string): string {
  const [y,m,d] = date.split("-").map(Number);
  const target = Date.UTC(y,m-1,d);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23" }).formatToParts(new Date(target));
  const v = Object.fromEntries(parts.map(p => [p.type,p.value]));
  const represented = Date.UTC(Number(v.year),Number(v.month)-1,Number(v.day),Number(v.hour),Number(v.minute),Number(v.second));
  return new Date(target - (represented-target)).toISOString();
}
export function getReportPeriods(today: string): { week: ReportPeriod; previousWeek: ReportPeriod; month: ReportPeriod; previousMonth: ReportPeriod } {
  const [y,m,d] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(y,m-1,d)).getUTCDay();
  const weekStart = addDays(today, -((weekday + 6) % 7));
  const [wy,wm,wd] = weekStart.split("-").map(Number);
  const elapsedDays = Math.max(1, Math.floor((Date.UTC(y,m-1,d)-Date.UTC(wy,wm-1,wd))/86400000)+1);
  const previousWeekStart = addDays(weekStart,-7);
  const previousMonthStart = m === 1 ? `${y-1}-12-01` : `${y}-${String(m-1).padStart(2,"0")}-01`;
  const monthStart = `${y}-${String(m).padStart(2,"0")}-01`;
  const previousMonthDays = new Date(Date.UTC(y,m-1,0)).getUTCDate();
  const comparableDays = Math.min(d, previousMonthDays);
  const previousMonthEnd = addDays(previousMonthStart, comparableDays);
  return {
    week: { start: weekStart, end: addDays(today,1) },
    previousWeek: { start: previousWeekStart, end: addDays(previousWeekStart,elapsedDays) },
    month: { start: monthStart, end: addDays(today,1) },
    previousMonth: { start: previousMonthStart, end: previousMonthEnd },
  };
}
export function topicIdFromAttempt(attempt: ReportAttempt): string | null {
  const relation = attempt.assessment_questions;
  const question = Array.isArray(relation) ? relation[0] : relation;
  return question?.subtopic_id ?? question?.topic_id ?? null;
}
export function summarizeReportPeriod(input: { sessions: ReportSession[]; attempts: ReportAttempt[]; revisions: ReportRevision[]; period: ReportPeriod; timezone: string }) {
  const inPeriod = (value: string) => { const date = localDateKey(new Date(value), input.timezone); return date >= input.period.start && date < input.period.end; };
  const sessions = input.sessions.filter(row => row.status === "completed" && inPeriod(row.started_at));
  const attempts = input.attempts.filter(row => inPeriod(row.answered_at));
  const revisions = input.revisions.filter(row => inPeriod(row.reviewed_at));
  const correct = attempts.filter(row => row.is_correct).length;
  const topics = new Set<string>();
  for (const row of sessions) if (row.topic_id) topics.add(row.topic_id);
  for (const row of attempts) { const id = topicIdFromAttempt(row); if (id) topics.add(id); }
  for (const row of revisions) topics.add(row.topic_id);
  return {
    studyDays: new Set(sessions.filter(row => row.duration_minutes >= 10).map(row => localDateKey(new Date(row.started_at),input.timezone))
      .concat(attempts.map(row=>localDateKey(new Date(row.answered_at),input.timezone)),revisions.map(row=>localDateKey(new Date(row.reviewed_at),input.timezone)))).size,
    focusMinutes: sessions.reduce((sum,row)=>sum+Math.max(0,row.duration_minutes),0),
    questionsAttempted: attempts.length,
    correct,
    accuracy: attempts.length ? Math.round(correct/attempts.length*100) : null,
    revisions: revisions.length,
    topicIds: [...topics],
  };
}
