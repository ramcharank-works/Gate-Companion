import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  CONSISTENCY_CHALLENGE_OPTIONS,
  getChallengeProgress,
  getConsistencyEncouragement,
  getLegacyBestStreak,
  getStudyConsistencySummary,
  shiftStudyDate,
  type ConsistencyChallenge,
  type LegacyActivityDay,
  type StudyConsistencyDay,
} from "../../domain/learning/streak";

type Props = { userId: string; timezone: string; dailyGoalMinutes: number; refreshToken: string };

function dateInZone(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

export default function DailyStreak({ userId, timezone, dailyGoalMinutes, refreshToken }: Props) {
  const [days, setDays] = useState<StudyConsistencyDay[]>([]);
  const [legacyDays, setLegacyDays] = useState<LegacyActivityDay[]>([]);
  const [challenges, setChallenges] = useState<ConsistencyChallenge[]>([]);
  const [challengeDuration, setChallengeDuration] = useState("7");
  const [loading, setLoading] = useState(true);
  const [savingChallenge, setSavingChallenge] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [loadError, setLoadError] = useState("");
  const today = dateInZone(timezone);

  const load = useCallback(async () => {
    if (!supabase) { setUnavailable(true); setLoading(false); return; }
    setLoading(true);
    setLoadError("");
    const sync = await supabase.rpc("sync_study_consistency_challenges");
    if (sync.error) {
      setUnavailable(true);
      setLoadError("Your consistency data is temporarily unavailable. Your saved study sessions have not been changed.");
      setLoading(false);
      return;
    }
    const [dayResult, legacyResult, challengeResult] = await Promise.all([
      supabase.rpc("get_study_consistency_days"),
      supabase.rpc("get_study_streak_days", { p_timezone: timezone }),
      supabase.rpc("get_study_consistency_challenges"),
    ]);
    if (dayResult.error || challengeResult.error) {
      setUnavailable(true);
      setLoadError("We couldn't load your saved study consistency. Your study records are untouched; please refresh later.");
      setLoading(false);
      return;
    }
    const nextDays = (dayResult.data ?? []) as StudyConsistencyDay[];
    setDays(nextDays);
    setLegacyDays(legacyResult.error ? [] : (legacyResult.data ?? []) as LegacyActivityDay[]);
    setChallenges((challengeResult.data ?? []) as ConsistencyChallenge[]);
    setUnavailable(false);
    setLoading(false);
  }, [timezone]);

  useEffect(() => { void load(); }, [load, userId, refreshToken]);

  const summary = useMemo(
    () => getStudyConsistencySummary(days, today, dailyGoalMinutes),
    [days, today, dailyGoalMinutes],
  );
  const encouragement = getConsistencyEncouragement(summary);
  const trackingStart = days[0]?.tracking_start_date ?? today;
  const legacyBest = getLegacyBestStreak(legacyDays, trackingStart);
  const activeChallenge = challenges.find(challenge => challenge.status === "active");
  const pastChallenges = challenges.filter(challenge => challenge.status !== "active").slice(0, 3);
  const challengeProgress = activeChallenge ? getChallengeProgress(activeChallenge, days, today) : null;
  const nextMilestone = CONSISTENCY_CHALLENGE_OPTIONS.find(item => summary.bestStreak < item.days);
  const earnedMilestone = [...CONSISTENCY_CHALLENGE_OPTIONS].reverse().find(item => summary.bestStreak >= item.days);
  const calendar = Array.from({ length: 84 }, (_, index) => {
    const date = shiftStudyDate(today, index - 83);
    return {
      date,
      active: summary.qualifyingDates.has(date),
      legacy: date < trackingStart && legacyDays.some(row => row.activity_date === date),
      isToday: date === today,
    };
  });

  useEffect(() => {
    if (!summary.todayQualifies || typeof window === "undefined") {
      setShowCelebration(false);
      return;
    }
    const key = "gate-companion:study-goal-celebrated:" + userId + ":" + today;
    try {
      if (window.localStorage.getItem(key) === "1") {
        setShowCelebration(false);
      } else {
        window.localStorage.setItem(key, "1");
        setShowCelebration(true);
      }
    } catch {
      setShowCelebration(false);
    }
  }, [summary.todayQualifies, userId, today]);

  async function createChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || savingChallenge || activeChallenge) return;
    setSavingChallenge(true);
    const { error } = await supabase.rpc("create_study_consistency_challenge", {
      p_duration_days: Number(challengeDuration),
    });
    if (error) setLoadError(error.message);
    else await load();
    setSavingChallenge(false);
  }

  return (
    <section className="daily-streak consistency-system" aria-labelledby="daily-streak-title">
      <div className="daily-streak-heading">
        <div>
          <span className="eyebrow">YOUR STUDY ROUTINE</span>
          <h2 id="daily-streak-title">Study consistency</h2>
          <p className="consistency-intro">A qualifying day means reaching your saved daily study goal with completed focus or practice-timer sessions.</p>
        </div>
        <span className="streak-gift-mark" aria-hidden="true">✦</span>
      </div>

      {loading ? <p className="streak-loading">Gathering your study-day history…</p> : unavailable ? (
        <div className="streak-unavailable" role="status">
          <strong>Consistency history is temporarily unavailable.</strong>
          <p>{loadError}</p>
        </div>
      ) : <>
        <div className="consistency-today">
          <div className="consistency-today-top">
            <div><span className="eyebrow">TODAY'S STUDY GOAL</span><strong>{summary.todayMinutes} <small>/ {summary.todayGoalMinutes} min</small></strong></div>
            <span className={"consistency-state " + (summary.todayQualifies ? "is-done" : summary.todayMinutes > 0 ? "is-progress" : "")}>
              {summary.todayQualifies ? "Goal achieved" : summary.todayMinutes > 0 ? "In progress" : "Not started"}
            </span>
          </div>
          <div className="consistency-progress" role="progressbar" aria-label="Today's study goal progress" aria-valuemin={0} aria-valuemax={summary.todayGoalMinutes} aria-valuenow={Math.min(summary.todayMinutes, summary.todayGoalMinutes)}>
            <span style={{ width: Math.min(100, summary.todayMinutes / Math.max(1, summary.todayGoalMinutes) * 100) + "%" }} />
          </div>
          <p>{summary.todayQualifies
            ? "Today's commitment is complete. You can stop here or continue if you planned to."
            : summary.todayMinutes > 0
              ? summary.remainingMinutes + " minutes remaining to qualify for today's study streak."
              : "Start with a manageable session. Only saved completed study sessions count."}</p>
          {dailyGoalMinutes !== summary.todayGoalMinutes && <small className="consistency-note">Your updated daily goal takes effect tomorrow; today's target stays unchanged.</small>}
        </div>

        <div className="streak-summary-grid">
          <div className="streak-number-card"><span>CURRENT STREAK</span><strong>{summary.currentStreak} <small>day{summary.currentStreak === 1 ? "" : "s"}</small></strong><p>{summary.todayQualifies ? "Today's goal achieved" : "Consecutive qualifying days"}</p></div>
          <div className="streak-number-card"><span>PERSONAL BEST</span><strong>{summary.bestStreak} <small>day{summary.bestStreak === 1 ? "" : "s"}</small></strong><p>Longest goal-based streak</p></div>
          <div className="streak-number-card"><span>QUALIFYING DAYS</span><strong>{summary.totalQualifyingDays}</strong><p>Since consistency tracking began</p></div>
        </div>

        <div className="streak-appreciation" role="status">
          <span className="streak-appreciation-icon" aria-hidden="true">{summary.todayQualifies ? "💚" : "🌱"}</span>
          <div><strong>{encouragement.title}</strong><p>{encouragement.message}</p></div>
        </div>

        {showCelebration && <div className="consistency-celebration" role="status" aria-live="polite">
          <span aria-hidden="true">✦</span>
          <div><strong>{earnedMilestone && summary.currentStreak === earnedMilestone.days ? earnedMilestone.title + "!" : "Daily study goal completed!"}</strong><p>{earnedMilestone && summary.currentStreak === earnedMilestone.days ? earnedMilestone.message : "Another day of steady preparation. Your effort has been recorded."}</p></div>
        </div>}

        <div className="streak-calendar-heading"><strong>Study calendar · Last 12 weeks</strong><span>Bright = daily goal achieved</span></div>
        <div className="streak-calendar" role="img" aria-label="Study consistency calendar for the last twelve weeks. Bright squares met the daily study goal; muted squares show earlier activity under the previous rule.">
          {calendar.map(day => <span key={day.date} className={"streak-day " + (day.active ? "is-active " : "") + (day.legacy ? "is-legacy " : "") + (day.isToday ? "is-today" : "")} title={day.date + ": " + (day.active ? "Daily goal achieved" : day.legacy ? "Earlier activity under previous streak rules" : "Daily goal not achieved")} />)}
        </div>
        <div className="streak-legend"><span><i className="streak-day is-active" /> Goal achieved</span><span><i className="streak-day is-legacy" /> Earlier activity</span><span><i className="streak-day" /> Not achieved</span></div>

        <div className="consistency-challenge">
          <div className="consistency-section-heading"><div><span className="eyebrow">YOUR PERSONAL MILESTONE</span><h3>Consistency challenge</h3></div><span className="consistency-challenge-mark" aria-hidden="true">◇</span></div>
          {activeChallenge && challengeProgress ? <>
            <div className="consistency-challenge-top"><strong>{activeChallenge.duration_days}-day consistency journey</strong><span>{challengeProgress.completedDays} / {challengeProgress.totalDays} days</span></div>
            <div className="consistency-progress challenge-progress" role="progressbar" aria-label="Consistency challenge progress" aria-valuemin={0} aria-valuemax={challengeProgress.totalDays} aria-valuenow={challengeProgress.completedDays}>
              <span style={{ width: (challengeProgress.completedDays / challengeProgress.totalDays * 100) + "%" }} />
            </div>
            <p>{challengeProgress.missed
              ? "This challenge has ended because a day was missed. Your overall streak and previous achievements remain."
              : challengeProgress.completed
                ? "Challenge completed. A meaningful milestone in your consistency journey."
                : "One completed daily goal counts as one consecutive challenge day. The challenge is separate from your overall streak."}</p>
          </> : <form className="consistency-challenge-form" onSubmit={createChallenge}>
            <label htmlFor="consistency-challenge-duration">Choose your next challenge</label>
            <select id="consistency-challenge-duration" value={challengeDuration} onChange={event => setChallengeDuration(event.target.value)}>
              {CONSISTENCY_CHALLENGE_OPTIONS.map(option => <option key={option.days} value={option.days}>{option.days} days — {option.title}</option>)}
            </select>
            <button className="primary-button" type="submit" disabled={savingChallenge}>{savingChallenge ? "Creating…" : "Start my challenge"}</button>
            <small>One completed daily goal counts as one consecutive challenge day. You can start another after this one ends.</small>
            {loadError && <small role="alert">{loadError}</small>}
          </form>}
          {pastChallenges.length > 0 && <div className="consistency-challenge-history"><strong>My consistency journey</strong>{pastChallenges.map(challenge => { const badge = CONSISTENCY_CHALLENGE_OPTIONS.find(option => option.days === challenge.duration_days); return <div key={challenge.id}><span>{challenge.duration_days}-day challenge · {badge?.title ?? "Milestone"}</span><small className={challenge.status === "completed" ? "challenge-completed" : "challenge-missed"}>{challenge.status === "completed" ? "Badge earned" : "Ended · ready to restart"}</small></div>; })}</div>}
        </div>

        <div className="consistency-milestone">
          <span className="eyebrow">PERSONAL STREAK MILESTONE</span>
          <strong>{earnedMilestone ? earnedMilestone.title : nextMilestone ? nextMilestone.title : "Preparation Champion"}</strong>
          <p>{earnedMilestone ? earnedMilestone.message : nextMilestone ? "Reach " + nextMilestone.days + " consecutive qualifying days to earn this milestone." : "You've reached the 100-day milestone. Keep choosing a routine that works for you."}</p>
          {nextMilestone && <small>{summary.bestStreak} / {nextMilestone.days} days · Milestones are based on your personal best.</small>}
        </div>

        {legacyBest > 0 && <p className="consistency-legacy-note">Earlier activity history is preserved separately. Your previous-rule best in the last 12 months was {legacyBest} days; it is not converted into a goal-based streak.</p>}
        <p className="streak-rules">Only saved completed focus-timer and practice-timer sessions count. Manually entered task time, planner checkmarks, app opens, practice answers by themselves and revision checkmarks do not add minutes. Session time is recorded elapsed time, not proof of attention. Daily goal changes take effect the next local calendar day.</p>
      </>}
    </section>
  );
}
