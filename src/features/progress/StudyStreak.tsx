import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  buildStudyStreakCalendar,
  buildStudyStreakSummary,
  type StudyActivityDay,
} from "../../domain/learning/studyStreak";

type Props = { timezone: string };

const localDate = (timezone: string) => new Intl.DateTimeFormat("en-CA", {
  timeZone: timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const formatDate = (date: string) => new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(date + "T12:00:00Z"));

function intensity(day: StudyActivityDay) {
  const score = (day.study_minutes >= 10 ? 1 : 0) + (day.practice_answers > 0 ? 1 : 0) + (day.revision_reviews > 0 ? 1 : 0);
  return score;
}

export default function StudyStreak({ timezone }: Props) {
  const [activityDays, setActivityDays] = useState<StudyActivityDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const today = localDate(timezone);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) {
        setError("Study activity is unavailable until the database is connected.");
        setLoading(false);
        return;
      }
      const { data, error: loadError } = await supabase.rpc("get_study_streak_days", {
        p_timezone: timezone,
      });
      if (!alive) return;
      if (loadError) setError(loadError.message);
      else setActivityDays((data ?? []) as StudyActivityDay[]);
      setLoading(false);
    }
    setLoading(true);
    load();
    return () => { alive = false; };
  }, [timezone]);

  const summary = useMemo(() => buildStudyStreakSummary(activityDays, today), [activityDays, today]);
  const calendar = useMemo(() => buildStudyStreakCalendar(activityDays, today), [activityDays, today]);
  const selected = selectedDate ? calendar.find((day) => day.date === selectedDate) : null;
  const todayActive = activityDays.some((day) => day.activity_date === today);

  return (
    <section className="study-streak" aria-labelledby="study-streak-title">
      <div className="study-streak-heading">
        <div>
          <span className="eyebrow">YOUR STUDY RHYTHM</span>
          <h2 id="study-streak-title">Consistency, over time.</h2>
          <p>Small, real study actions add up. This tracks activity, not mastery.</p>
        </div>
        <span className={`streak-today-status ${todayActive ? "is-active" : ""}`}>
          {loading ? "Updating…" : todayActive ? "Active today" : "Today is open"}
        </span>
      </div>

      {error ? <p className="form-message error-message" role="alert">{error}</p> : (
        <>
          <div className="streak-stats">
            <article><span>CURRENT STREAK</span><strong>{loading ? "—" : summary.currentStreak}<small> days</small></strong><p>{summary.currentStreak ? "Keep your own pace." : "A fresh day is always available."}</p></article>
            <article><span>BEST STREAK</span><strong>{loading ? "—" : summary.bestStreak}<small> days</small></strong><p>Your longest run in the past year.</p></article>
            <article><span>ACTIVE DAYS</span><strong>{loading ? "—" : summary.activeDays}<small> / 365</small></strong><p>Days with a meaningful study action.</p></article>
          </div>

          <div className="streak-calendar-header">
            <strong>Past year</strong>
            <span>Less <i className="streak-legend level-0" /><i className="streak-legend level-1" /><i className="streak-legend level-2" /><i className="streak-legend level-3" /> More</span>
          </div>
          <div className="streak-calendar-scroll">
            <div className="streak-weekdays" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
            <div className="streak-calendar" role="group" aria-label="Study activity for the past year">
              {calendar.map((day) => {
                const level = intensity(day);
                const label = `${day.date}: ${day.study_minutes} study minutes, ${day.practice_answers} practice answers, ${day.revision_reviews} revision reviews`;
                return <button
                  key={day.date}
                  type="button"
                  className={`streak-day level-${level} ${selectedDate === day.date ? "selected" : ""}`}
                  title={label}
                  aria-label={label}
                  aria-pressed={selectedDate === day.date}
                  onClick={() => setSelectedDate(day.date)}
                />;
              })}
            </div>
          </div>
          <div className="streak-selected-day" aria-live="polite">
            {selected ? <><strong>{formatDate(selected.date)}</strong><span>{selected.study_minutes} min · {selected.practice_answers} answers · {selected.revision_reviews} reviews</span></> : <span>Select a day to inspect your activity.</span>}
          </div>
          <p className="streak-footnote">A day counts with a completed 10-minute focus session, a submitted practice answer, or a completed revision. Rest days are normal. Your history stays private.</p>
        </>
      )}
    </section>
  );
}
