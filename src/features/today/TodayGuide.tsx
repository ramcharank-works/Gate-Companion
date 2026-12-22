import type { ReactNode } from "react";
import { recommendToday } from "../../domain/learning/todayRecommendation";

type Topic = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  status: "not_started" | "learning" | "completed";
  confidence: number | null;
};
type Subject = { id: string; name: string; topics: Topic[] };
type RevisionItem = { id: string; topic_id: string; due_at: string; review_count: number; status: "scheduled" | "completed" };
type StudyTask = { id: string; title: string; topic_id: string | null; scheduled_date: string; estimated_minutes: number | null; status: "pending" | "in_progress" | "paused" | "completed" | "cancelled"; is_pinned:boolean };

type Props = {
  subjects: Subject[];
  revisions: RevisionItem[];
  tasks: StudyTask[];
  today: string;
  dailyMinutes: number;
  timezone: string;
  onOpenTopic: (topic: Topic) => void;
  onGoToPlanner: () => void;
  onStartTask: (taskId: string) => void;
};

function GuideAction({ label, children }: { label: string; children: ReactNode }) {
  return <div className="today-guide-detail"><span>{label}</span>{children}</div>;
}

export default function TodayGuide({ subjects, revisions, tasks, today, dailyMinutes, timezone, onOpenTopic, onGoToPlanner, onStartTask }: Props) {
  const allTopics = subjects.flatMap((subject) => subject.topics.map((topic) => ({ ...topic, subjectName: subject.name })));
  const recommendation = recommendToday({
    today,
    dailyAvailableMinutes: dailyMinutes,
    timezone,
    topics: allTopics,
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      topicId: task.topic_id,
      scheduledDate: task.scheduled_date,
      estimatedMinutes: task.estimated_minutes,
      status: task.status,
      isPinned: task.is_pinned,
    })),
    revisions: revisions
      .filter((revision) => revision.status === "scheduled")
      .map((revision) => ({
        id: revision.id,
        topicId: revision.topic_id,
        dueAt: revision.due_at,
      })),
  });

  const recommendedTopic = "topic" in recommendation ? recommendation.topic : undefined;
  const sourceTopic = recommendedTopic
    ? subjects.flatMap((subject) => subject.topics).find((topic) => topic.id === recommendedTopic.id)
    : undefined;
  const plannedTask = recommendation.kind === "planned-task";
  const dueRevision = recommendation.kind === "revision";
  const todayTasks = tasks.filter((task) => task.scheduled_date === today && task.status !== "completed" && task.status !== "cancelled");
  const taskMinutes = todayTasks.reduce((sum, task) => sum + (task.estimated_minutes ?? 0), 0);
  const remaining = Math.max(0, dailyMinutes - taskMinutes);
  const suggestedMinutes = recommendation.durationMinutes ?? 0;
  const dueCount = revisions.filter((item) => item.status === "scheduled" && new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(item.due_at)) <= today).length;

  return (
    <section className="today-guide" id="today">
      <div className="today-guide-heading">
        <div><span className="eyebrow">YOUR DAILY TRAINER</span><h2>Today, one step at a time.</h2></div>
        <span className="today-guide-date">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short" }).format(new Date(`${today}T12:00:00`))}</span>
      </div>
      <div className="today-guide-card">
        <div className="today-guide-card-copy">
          <span className="today-guide-kicker">YOUR NEXT BEST ACTION</span>
          <h3>{plannedTask ? "Continue your planned work" : dueRevision ? "Review" : recommendation.kind === "continue-topic" ? "Continue learning" : recommendation.kind === "start-topic" ? "Start learning" : "Keep your learning active"}</h3>
          <strong className="today-guide-topic">{recommendation.kind === "planned-task" ? recommendation.title : recommendedTopic?.name ?? "Practice and revise"}</strong>
          <p>{recommendation.reason}</p>
          <span className="today-guide-subject">{suggestedMinutes ? `${suggestedMinutes} min suggested` : "Suggested next step"}{plannedTask ? " · already in your planner" : recommendedTopic ? ` · ${recommendedTopic.subjectName}` : ""}</span>
        </div>
        <button className="primary-button" type="button" disabled={!plannedTask && !sourceTopic} onClick={() => plannedTask ? onStartTask(recommendation.taskId) : sourceTopic && onOpenTopic(sourceTopic)}>
          {plannedTask ? recommendation.taskStatus === "paused" ? "Resume task" : recommendation.taskStatus === "in_progress" ? "Continue task" : "Start planned task" : dueRevision ? "Review this topic" : recommendation.kind === "continue-topic" ? "Continue topic" : "Start this topic"} <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="today-guide-details">
        <GuideAction label="TODAY'S COMMITMENTS">
          <strong>{todayTasks.length} unfinished task{todayTasks.length === 1 ? "" : "s"}</strong>
          <small>{taskMinutes ? `${taskMinutes} minutes planned in your planner` : "No tasks scheduled yet. Keep today's plan realistic."}</small>
        </GuideAction>
        <GuideAction label="TIME BUDGET">
          <strong>{remaining} min available</strong>
          <small>From your {dailyMinutes}-minute daily target, before adding any new work.</small>
        </GuideAction>
        <GuideAction label="REVISION QUEUE">
          <strong>{dueCount} due now</strong>
          <small>Reviews are reminders to retrieve and check what you remember.</small>
        </GuideAction>
      </div>
      <p className="today-guide-footnote">Guidance is based on your saved syllabus and review dates. Studying or completing a task is not automatically treated as mastery.</p>
    </section>
  );
}
