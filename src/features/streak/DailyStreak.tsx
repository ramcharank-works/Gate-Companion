import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { getStreakMessage, getStreakSummary, STREAK_REWARDS, type StreakActivityDay } from "../../domain/learning/streak";

type Props = { userId: string; timezone: string; refreshToken: string };

function dateInZone(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export default function DailyStreak({ userId, timezone, refreshToken }: Props) {
  const [rows, setRows] = useState<StreakActivityDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const today = dateInZone(timezone);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    async function load() {
      if (!supabase) { if (alive) { setUnavailable(true); setLoading(false); } return; }
      const { data, error } = await supabase.rpc("get_study_streak_days", { p_timezone: timezone });
      if (!alive) return;
      if (error) {
        setUnavailable(true);
        setRows([]);
      } else {
        setUnavailable(false);
        setRows((data ?? []) as StreakActivityDay[]);
      }
      setLoading(false);
    }
    void load();
    return () => { alive = false; };
  }, [userId, timezone, refreshToken]);

  const summary = useMemo(() => getStreakSummary(rows, today), [rows, today]);
  const encouragement = getStreakMessage(summary);
  const earnedReward = [...STREAK_REWARDS].reverse().find(reward => summary.bestStreak >= reward.days);
  const nextReward = STREAK_REWARDS.find(reward => summary.bestStreak < reward.days);
  const calendar = Array.from({ length: 84 }, (_, index) => {
    const date = shiftDate(today, index - 83);
    return { date, active: summary.activeDates.has(date), isToday: date === today };
  });

  return (
    <section className="daily-streak" aria-labelledby="daily-streak-title">
      <div className="daily-streak-heading">
        <div><span className="eyebrow">YOUR LITTLE WINS</span><h2 id="daily-streak-title">Daily streak</h2></div>
        <span className="streak-gift-mark" aria-hidden="true">🎁</span>
      </div>
      {loading ? <p className="streak-loading">Gathering your study-day history…</p> : unavailable ? (
        <div className="streak-unavailable" role="status">
          <strong>Your streak history is taking a break.</strong>
          <p>We couldn't load the saved activity summary. Your study records are untouched; try refreshing the page.</p>
        </div>
      ) : <>
        <div className="streak-summary-grid">
          <div className="streak-number-card"><span>CURRENT RHYTHM</span><strong>{summary.currentStreak} <small>day{summary.currentStreak === 1 ? "" : "s"}</small></strong><p>{summary.todayActive ? "You've checked in today." : "Consecutive active days"}</p></div>
          <div className="streak-number-card"><span>BEST · 12 MONTHS</span><strong>{summary.bestStreak} <small>day{summary.bestStreak === 1 ? "" : "s"}</small></strong><p>Your longest run so far</p></div>
          <div className="streak-number-card"><span>ACTIVE · 12 MONTHS</span><strong>{summary.totalActiveDays}</strong><p>Days with a real study action</p></div>
        </div>
        <div className="streak-appreciation" role="status">
          <span className="streak-appreciation-icon" aria-hidden="true">{summary.todayActive ? "💚" : "🌱"}</span>
          <div><strong>{encouragement.title}</strong><p>{encouragement.message}</p></div>
        </div>
        <div className="streak-calendar-heading"><strong>Last 12 weeks</strong><span>One square = one active day</span></div>
        <div className="streak-calendar" role="img" aria-label="Activity calendar for the last twelve weeks. Highlighted squares are active study days.">
          {calendar.map(day => <span key={day.date} className={`streak-day ${day.active ? "is-active" : ""} ${day.isToday ? "is-today" : ""}`} title={`${day.date}: ${day.active ? "Active study day" : "No qualifying activity recorded"}`} />)}
        </div>
        <div className="streak-legend"><span><i className="streak-day is-active" /> Active day</span><span><i className="streak-day" /> Rest / no activity</span></div>
        <div className="streak-reward-card">
          <div className="streak-reward-icon" aria-hidden="true">🎁</div>
          <div className="streak-reward-copy">
            <span className="eyebrow">{earnedReward ? "A LITTLE GIFT UNLOCKED" : "YOUR FIRST LITTLE GIFT"}</span>
            <strong>{earnedReward ? earnedReward.title : nextReward?.title ?? "Keep your own pace"}</strong>
            <p>{earnedReward ? earnedReward.message : `Reach ${nextReward?.days ?? 3} active days to unlock: ${nextReward?.gift ?? "a new celebration"}.`}</p>
            {nextReward && <><div className="streak-reward-progress" role="progressbar" aria-label="Progress toward next streak gift" aria-valuemin={0} aria-valuemax={nextReward.days} aria-valuenow={Math.min(summary.bestStreak,nextReward.days)}><span style={{width:`${Math.min(100,summary.bestStreak/nextReward.days*100)}%`}} /></div><small>Next milestone: {summary.bestStreak} / {nextReward.days} active days · {nextReward.gift}</small></>}
          </div>
        </div>
        <p className="streak-rules">A day counts after a completed focus session of 10+ minutes, a submitted practice answer, or a completed revision. Opening the app alone doesn't count. No extra reward for longer hours.</p>
      </>}
    </section>
  );
}
