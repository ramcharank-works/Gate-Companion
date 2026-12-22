import type { ReactNode } from "react";

type Topic = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  status: "not_started" | "learning" | "completed";
};
type Subject = { id: string; name: string; topics: Topic[] };
type RevisionItem = { id: string; topic_id: string; due_at: string; review_count: number };
type StudyTask = { id: string; title: string; topic_id: string | null; scheduled_date: string; estimated_minutes: number | null; status: "pending" | "completed" };

type Props = {
  subjects: Subject[];
  revisions: RevisionItem[];
  tasks: StudyTask[];
  today: string;
  dailyMinutes: number;
  onOpenTopic: (topic: Topic) => void;
  onGoToPlanner: () => void;
};

function GuideAction({ label, children }: { label: string; children: ReactNode }) {
  return <div className="today-guide-detail"><span>{label}</span>{children}</div>;
}

export default function TodayGuide({ subjects, revisions, tasks, today, dailyMinutes, onOpenTopic, onGoToPlanner }: Props) {
  const allTopics = subjects.flatMap((subject) => subject.topics.map((topic) => ({ ...topic, subjectName: subject.name })));
  const topicById = new Map(allTopics.map((topic) => [topic.id, topic]));
  const plannedTask = tasks.find((task) => task.scheduled_date === today && task.status !== "completed");
  const dueRevision = revisions
    .filter((item) => item.due_at.slice(0, 10) <= today)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))[0];
  const learningTopic = allTopics.find((topic) => topic.status === "learning");
  const nextTopic = allTopics.find((topic) => topic.status === "not_started");
  const recommendedTopic = dueRevision ? topicById.get(dueRevision.topic_id) : learningTopic ?? nextTopic;
  const reason = plannedTask
    ? "You already committed to this work today. Keep your own plan in control before adding more study."
    : dueRevision
    ? "This topic is due for a review. Revisiting it now helps you check what has stayed in memory."
    : learningTopic
      ? "You have already started this topic. Continue it before opening too many new topics."
      : nextTopic
        ? "This is the next unstarted topic in your current syllabus. Begin with the core idea, then work through an example."
        : "Your current syllabus topics are all marked as studied. Use revision and practice to keep checking your understanding.";
  const todayTasks = tasks.filter((task) => task.scheduled_date === today && task.status !== "completed");
  const taskMinutes = todayTasks.reduce((sum, task) => sum + (task.estimated_minutes ?? 0), 0);
  const remaining = Math.max(0, dailyMinutes - taskMinutes);

  return (
    <section className="today-guide" id="today">
      <div className="today-guide-heading">
        <div><span className="eyebrow">YOUR DAILY TRAINER</span><h2>Today, one step at a time.</h2></div>
        <span className="today-guide-date">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short" }).format(new Date(`${today}T12:00:00`))}</span>
      </div>
      <div className="today-guide-card">
        <div className="today-guide-card-copy">
          <span className="today-guide-kicker">YOUR NEXT BEST ACTION</span>
          <h3>{plannedTask ? "Continue your planned work" : recommendedTopic ? (dueRevision ? "Review" : learningTopic ? "Continue learning" : "Start learning") : "Keep your learning active"}</h3>
          <strong className="today-guide-topic">{plannedTask?.title ?? recommendedTopic?.name ?? "Practice and revise"}</strong>
          <p>{reason}</p>
          {plannedTask ? <span className="today-guide-subject">{plannedTask.estimated_minutes ?? "Flexible"} min · already in your planner</span> : recommendedTopic && <span className="today-guide-subject">{recommendedTopic.subjectName}</span>}
        </div>
        <button className="primary-button" type="button" disabled={!plannedTask && !recommendedTopic} onClick={() => plannedTask ? onGoToPlanner() : recommendedTopic && onOpenTopic(recommendedTopic)}>
          {plannedTask ? "Go to today’s plan" : dueRevision ? "Open revision" : learningTopic ? "Continue topic" : "Start this topic"} <span aria-hidden="true">↗</span>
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
          <strong>{revisions.filter((item) => item.due_at.slice(0, 10) <= today).length} due now</strong>
          <small>Reviews are reminders to retrieve and check what you remember.</small>
        </GuideAction>
      </div>
      <p className="today-guide-footnote">Guidance is based on your saved syllabus and review dates. Studying or completing a task is not automatically treated as mastery.</p>
    </section>
  );
}
