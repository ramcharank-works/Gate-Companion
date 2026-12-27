import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { addDays, getReportPeriods, localDateKey, periodStartIso, summarizeReportPeriod, topicIdFromAttempt, type ReportAttempt, type ReportRevision, type ReportSession, type ReportTopicProgress } from "../../domain/learning/preparationReports";
import { buildStudyStreakSummary, type StudyActivityDay } from "../../domain/learning/studyStreak";

type Subject = { id: string; name: string; topics: { id: string; name: string; subtopics?: { id: string; name: string }[] }[] };
type Props = { userId: string; timezone: string; subjects: Subject[]; variant: "weekly" | "monthly" };
type Data = { sessions: ReportSession[]; attempts: ReportAttempt[]; revisions: ReportRevision[]; progress: ReportTopicProgress[]; activityDays: StudyActivityDay[] };
const empty: Data = { sessions: [], attempts: [], revisions: [], progress: [], activityDays: [] };

async function allRows<T>(makeQuery: (from: number, to: number) => any): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await makeQuery(from, from + 999);
    if (error) throw error;
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
const shortDate = (date: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
const delta = (current: number, previous: number) => previous === 0 ? (current === 0 ? "0" : "new") : `${current - previous > 0 ? "+" : ""}${current - previous}`;
const topicLabel = (id: string, subjects: Subject[]) => {
  for (const subject of subjects) {
    for (const topic of subject.topics) {
      if (topic.id === id) return subject.name + ": " + topic.name;
      const subtopic = topic.subtopics?.find(item => item.id === id);
      if (subtopic) return subject.name + ": " + topic.name + " / " + subtopic.name;
    }
  }
  return "Syllabus topic";
};
const dayBeforeEnd = (end: string) => { const [y,m,d] = end.split("-").map(Number); return new Date(Date.UTC(y,m-1,d-1)).toISOString().slice(0,10); };

export default function PreparationReports({ userId, timezone, subjects, variant }: Props) {
  const [data, setData] = useState<Data>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const today = localDateKey(new Date(), timezone);
  const periods = useMemo(() => getReportPeriods(today), [today]);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) { setError("Reports are unavailable while the database is disconnected."); setLoading(false); return; }
      setLoading(true); setError("");
      try {
        const fromIso = periodStartIso(periods.previousMonth.start, timezone);
        const toIso = periodStartIso(addDays(today, 1), timezone);
        const [sessions, attempts, revisions, progress, streakResult] = await Promise.all([
          allRows<ReportSession>((from,to) => supabase!.from("study_sessions").select("started_at,duration_minutes,status,topic_id").eq("user_id",userId).gte("started_at",fromIso).lt("started_at",toIso).order("started_at").range(from,to)),
          allRows<ReportAttempt>((from,to) => supabase!.from("question_attempts").select("answered_at,is_correct,assessment_questions(topic_id,subtopic_id)").eq("user_id",userId).gte("answered_at",fromIso).lt("answered_at",toIso).order("answered_at").range(from,to)),
          allRows<ReportRevision>((from,to) => supabase!.from("revision_events").select("reviewed_at,topic_id").eq("user_id",userId).gte("reviewed_at",fromIso).lt("reviewed_at",toIso).order("reviewed_at").range(from,to)),
          allRows<ReportTopicProgress>((from,to) => supabase!.from("topic_progress").select("topic_id,status,updated_at").eq("user_id",userId).order("topic_id").range(from,to)),
          supabase!.rpc("get_study_streak_days", { p_timezone: timezone }),
        ]);
        if (streakResult.error) throw streakResult.error;
        const activityDays = (streakResult.data ?? []) as StudyActivityDay[];
        if (alive) setData({ sessions, attempts, revisions, progress, activityDays });
      } catch (caught) {
        if (alive) setError(caught instanceof Error ? caught.message : "Could not load preparation reports.");
      } finally { if (alive) setLoading(false); }
    }
    void load();
    return () => { alive = false; };
  }, [userId, timezone, periods.previousMonth.start, periods.week.end, today]);

  const weekly = summarizeReportPeriod({ sessions: data.sessions, attempts: data.attempts, revisions: data.revisions, period: periods.week, timezone });
  const weeklyAsOf = dayBeforeEnd(periods.week.end);
  const weeklyStreak = buildStudyStreakSummary(data.activityDays.filter(day => day.activity_date <= weeklyAsOf), weeklyAsOf).currentStreak;
  const previousWeekly = summarizeReportPeriod({ sessions: data.sessions, attempts: data.attempts, revisions: data.revisions, period: periods.previousWeek, timezone });
  const monthly = summarizeReportPeriod({ sessions: data.sessions, attempts: data.attempts, revisions: data.revisions, period: periods.month, timezone });
  const previousMonthly = summarizeReportPeriod({ sessions: data.sessions, attempts: data.attempts, revisions: data.revisions, period: periods.previousMonth, timezone });
  const weeklyTopics = [...new Set(weekly.topicIds)].map(id => topicLabel(id, subjects));
  const monthlyTopics = [...new Set(monthly.topicIds)].map(id => topicLabel(id, subjects));

  const attemptsInMonth = data.attempts.filter(a => {
    const date = localDateKey(new Date(a.answered_at), timezone);
    return date >= periods.month.start && date < periods.month.end;
  });
  const attemptedTopicIds = [...new Set(attemptsInMonth.map(topicIdFromAttempt).filter((id): id is string => !!id))];
  const weakTopics = attemptedTopicIds.filter(id => { const rows = attemptsInMonth.filter(a => topicIdFromAttempt(a) === id); return rows.length >= 3 && rows.filter(a => a.is_correct).length / rows.length < 0.5; }).slice(0,4);
  const strongTopics = attemptedTopicIds.filter(id => { const rows = attemptsInMonth.filter(a => topicIdFromAttempt(a) === id); return rows.length >= 3 && rows.filter(a => a.is_correct).length / rows.length >= 0.8; }).slice(0,4);
  const weeklyAttempts = data.attempts.filter(a => { const date = localDateKey(new Date(a.answered_at), timezone); return date >= periods.week.start && date < periods.week.end; });
  const weeklyWeakTopics = [...new Set(weeklyAttempts.filter(a => !a.is_correct).map(topicIdFromAttempt).filter((id): id is string => !!id))]
    .filter(id => { const rows = weeklyAttempts.filter(a => topicIdFromAttempt(a) === id); return rows.length >= 3 && rows.filter(a => a.is_correct).length / rows.length < 0.5; }).slice(0,4);

  const subjectStats = subjects.map(subject => {
    const ids = new Set(subject.topics.flatMap(t => [t.id, ...(t.subtopics ?? []).map(subtopic => subtopic.id)]));
    const attempts = attemptsInMonth.filter(a => ids.has(topicIdFromAttempt(a) ?? ""));
    const correct = attempts.filter(a => a.is_correct).length;
    const completed = subject.topics.filter(t => data.progress.some(p => p.topic_id === t.id && p.status === "completed")).length;
    return { name: subject.name, completed, total: subject.topics.length, attempts: attempts.length, accuracy: attempts.length ? Math.round(correct / attempts.length * 100) : null };
  });

  return <div className="preparation-reports">
    {variant === "weekly" && <section className="report-card" aria-labelledby="weekly-report-title">
      <div className="section-heading"><div><span className="eyebrow">LAST COMPLETED WEEK</span><h2 id="weekly-report-title">Weekly report</h2></div><span className="section-count">{shortDate(periods.week.start)} – {shortDate(dayBeforeEnd(periods.week.end))}</span></div>
      {loading ? <p className="muted">Building your report from saved activity…</p> : error ? <p className="form-message error-message" role="alert">{error}</p> : <>
        <div className="report-metrics">
          <article><span>STUDY DAYS</span><strong>{weekly.studyDays}</strong><small>Streak at week end: {weeklyStreak} day{weeklyStreak === 1 ? "" : "s"}</small></article>
          <article><span>RECORDED FOCUS TIME</span><strong>{weekly.focusMinutes >= 60 ? `${Math.floor(weekly.focusMinutes/60)}h ${weekly.focusMinutes%60}m` : `${weekly.focusMinutes} min`}</strong><small>Saved session duration; attention is not verified</small></article>
          <article><span>QUESTIONS</span><strong>{weekly.questionsAttempted}</strong><small>{weekly.accuracy === null ? "No checked answers yet" : `${weekly.accuracy}% accuracy`}</small></article>
          <article><span>REVISIONS</span><strong>{weekly.revisions}</strong><small>Completed review events</small></article>
        </div>
        <p className="report-comparison">Compared with the previous completed week: focus {delta(weekly.focusMinutes,previousWeekly.focusMinutes)} min · questions {delta(weekly.questionsAttempted,previousWeekly.questionsAttempted)} · revisions {delta(weekly.revisions,previousWeekly.revisions)}. {weekly.accuracy === null || previousWeekly.accuracy === null ? "Accuracy comparison needs checked answers in both periods." : `Accuracy ${weekly.accuracy-previousWeekly.accuracy > 0 ? "+" : ""}${weekly.accuracy-previousWeekly.accuracy} percentage points.`}</p>
        <div className="report-detail"><strong>Subjects and topics covered</strong><p>{weeklyTopics.length ? weeklyTopics.slice(0,8).join(" · ") : "No topic-linked activity recorded in this period."}</p></div>
        <div className="report-detail"><strong>Areas needing attention</strong><p>{weeklyWeakTopics.length ? weeklyWeakTopics.map(id => topicLabel(id,subjects)).join(" · ") : "Not enough repeated low-accuracy evidence to identify a weaker topic yet."}</p></div>
      </>}
    </section>}
    {variant === "monthly" && <section className="report-card" aria-labelledby="monthly-insights-title">
      <div className="section-heading"><div><span className="eyebrow">MONTH TO DATE</span><h2 id="monthly-insights-title">Monthly insights</h2></div><span className="section-count">{shortDate(periods.month.start)} – {shortDate(dayBeforeEnd(periods.month.end))}</span></div>
      {loading ? <p className="muted">Building your monthly overview…</p> : error ? <p className="form-message error-message" role="alert">{error}</p> : <>
        <div className="report-metrics">
          <article><span>ACTIVE DAYS</span><strong>{monthly.studyDays}</strong><small>Study, practice or revision days</small></article>
          <article><span>RECORDED FOCUS TIME</span><strong>{monthly.focusMinutes} min</strong><small>Saved session duration; attention is not verified</small></article>
          <article><span>PRACTICE</span><strong>{monthly.questionsAttempted}</strong><small>{monthly.accuracy === null ? "Accuracy unavailable" : `${monthly.accuracy}% accuracy`}</small></article>
          <article><span>REVIEWS</span><strong>{monthly.revisions}</strong><small>Saved revision events</small></article>
        </div>
        <p className="report-comparison">Compared with the same elapsed days last month: focus {delta(monthly.focusMinutes,previousMonthly.focusMinutes)} min · questions {delta(monthly.questionsAttempted,previousMonthly.questionsAttempted)} · revisions {delta(monthly.revisions,previousMonthly.revisions)}. {monthly.accuracy === null || previousMonthly.accuracy === null ? "Accuracy trend unavailable without checked answers in both periods." : `Accuracy ${monthly.accuracy-previousMonthly.accuracy > 0 ? "+" : ""}${monthly.accuracy-previousMonthly.accuracy} percentage points.`}</p>
        <div className="report-detail"><strong>Topics covered</strong><p>{monthlyTopics.length ? monthlyTopics.slice(0,10).join(" · ") : "No topic-linked activity recorded this month."}</p></div>
        <div className="report-detail"><strong>Current syllabus status by subject</strong>{subjectStats.length ? subjectStats.map(s => <div className="report-subject" key={s.name}><div><strong>{s.name}</strong><span>{s.completed}/{s.total} topics marked studied · {s.attempts ? s.accuracy + "% accuracy" : "No attempts"}</span></div><small>{s.attempts} attempts</small></div>) : <p>No published subjects available.</p>}</div>
        <div className="report-detail"><strong>Stronger areas</strong><p>{strongTopics.length ? strongTopics.map(id => topicLabel(id,subjects)).join(" · ") : "No topic has enough repeated attempts at 80% or higher accuracy to identify a stronger area yet."}</p></div>
        <div className="report-detail"><strong>Areas needing attention</strong><p>{weakTopics.length ? weakTopics.map(id => topicLabel(id,subjects)).join(" · ") : "No topic has enough repeated attempts below 50% accuracy to identify a weaker area yet."}</p></div>
        <div className="report-detail"><strong>Preparation observations</strong><p>{monthly.studyDays === 0 && monthly.questionsAttempted === 0 && monthly.revisions === 0 ? "No preparation activity is saved for this month yet. Your report will become useful as you record study sessions, practice answers and revisions." : `You have logged activity across ${monthly.studyDays} days, completed ${monthly.revisions} revisions and attempted ${monthly.questionsAttempted} questions. This is an activity summary, not an exam-readiness score.`}</p></div>
      </>}
    </section>}
  </div>;
}
