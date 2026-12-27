import { useState, type ReactNode } from "react";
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
type StudyTask = { id: string; title: string; topic_id: string | null; scheduled_date: string; estimated_minutes: number | null; actual_minutes: number | null; status: "pending" | "in_progress" | "paused" | "completed" | "cancelled"; is_pinned:boolean };

type TopicPrerequisite = { topicId:string; prerequisiteTopicId:string; relationshipType:"strong"|"recommended" };
const addDateDays=(date:string,days:number)=>{const [year,month,day]=date.split("-").map(Number);return new Date(Date.UTC(year,month-1,day+days)).toISOString().slice(0,10);};
type Props = {
  subjects: Subject[];
  revisions: RevisionItem[];
  tasks: StudyTask[];
  prerequisites: TopicPrerequisite[];
  weakTopicIds: string[];
  today: string;
  dailyMinutes: number;
  timezone: string;
  onOpenTopic: (topic: Topic) => void;
  onStartTask: (taskId: string) => void;
  onAddRecommendation: (topic: Topic, minutes: number, reason: string, scheduledDate: string, title: string) => void;
  onShortenTask: (taskId: string, minutes: number) => Promise<number | null>;
  onDeferTask: (taskId: string) => void;
  onEditTask: (taskId: string) => void;
  onGoToPractice: () => void;
};

function GuideAction({ label, children }: { label: string; children: ReactNode }) {
  return <div className="today-guide-detail"><span>{label}</span>{children}</div>;
}

export default function TodayGuide({ subjects, revisions, tasks, prerequisites, weakTopicIds, today, dailyMinutes, timezone, onOpenTopic, onStartTask, onAddRecommendation, onShortenTask, onDeferTask, onEditTask, onGoToPractice }: Props) {
  const [excludedTopicIds,setExcludedTopicIds]=useState<string[]>([]);
  const [excludedTaskIds,setExcludedTaskIds]=useState<string[]>([]);
  const [actionMessage,setActionMessage]=useState("");
  const allTopics = subjects.flatMap((subject) => subject.topics.map((topic) => ({ ...topic, subjectName: subject.name })));
  const recommendation = recommendToday({
    today,
    dailyAvailableMinutes: dailyMinutes,
    timezone,
    excludedTopicIds,
    excludedTaskIds,
    prerequisites,
    weakTopicIds,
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
  const reviewAction = recommendation.kind === "revision" || recommendation.kind === "review-weak-topic" || recommendation.kind === "review-confidence" || recommendation.kind === "prerequisite";
  const todayTasks = tasks.filter((task) => task.scheduled_date === today && task.status !== "cancelled");
  const unfinishedTodayCount = todayTasks.filter((task) => task.status !== "completed").length;
  const loggedMinutes = todayTasks.reduce((sum, task) => sum + Math.max(0, task.actual_minutes ?? 0), 0);
  const remainingPlannedMinutes = todayTasks
    .filter(task => task.status !== "completed")
    .reduce((sum, task) => sum + Math.max(0, (task.estimated_minutes ?? 0) - (task.actual_minutes ?? 0)), 0);
  const taskMinutes = loggedMinutes + remainingPlannedMinutes;
  const completedWithoutTimeCount = todayTasks.filter(task => task.status === "completed" && (task.actual_minutes ?? 0) === 0).length;
  const remaining = Math.max(0, dailyMinutes - taskMinutes);
  const suggestedMinutes = recommendation.durationMinutes ?? 0;
  const dueCount = revisions.filter((item) => item.status === "scheduled" && new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(item.due_at)) <= today).length;

  return (
    <section className="today-guide" id="today">
      <div className="today-guide-heading">
        <div><span className="eyebrow">YOUR DAILY TRAINER</span><h2>Today, one step at a time.</h2></div>
        <span className="today-guide-date">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: timezone }).format(new Date(`${today}T12:00:00Z`))}</span>
      </div>
      <div className="today-guide-card">
        <div className="today-guide-card-copy">
          <span className="today-guide-kicker">YOUR NEXT BEST ACTION</span>
          <h3>{plannedTask ? "Continue your planned work" : recommendation.kind === "revision" ? "Review" : recommendation.kind === "review-weak-topic" ? "Revisit a topic that needs attention" : recommendation.kind === "review-confidence" ? "Build confidence" : recommendation.kind === "prerequisite" ? "Strengthen a foundation" : recommendation.kind === "continue-topic" ? "Continue learning" : recommendation.kind === "start-topic" ? "Start learning" : "Keep your learning active"}</h3>
          <strong className="today-guide-topic">{recommendation.kind === "planned-task" ? recommendation.title : recommendedTopic?.name ?? "Practice and revise"}</strong>
          <p>{recommendation.reason}</p>
          <span className="today-guide-subject">{suggestedMinutes ? `${suggestedMinutes} min suggested` : "Suggested next step"}{plannedTask ? " · already in your planner" : recommendedTopic ? ` · ${recommendedTopic.subjectName}` : ""}</span>
        </div>
        <div className="today-guide-actions">
          <button className="primary-button" type="button" disabled={!plannedTask && !sourceTopic && recommendation.kind !== "practice"} onClick={() => recommendation.kind === "planned-task" ? onStartTask(recommendation.taskId) : recommendation.kind === "practice" ? onGoToPractice() : sourceTopic && onAddRecommendation(sourceTopic,suggestedMinutes,recommendation.reason,today,reviewAction?"Review: "+sourceTopic.name:"Study: "+sourceTopic.name)}>
            {recommendation.kind === "planned-task" ? recommendation.taskStatus === "paused" ? "Resume task" : recommendation.taskStatus === "in_progress" ? "Continue task" : "Start planned task" : recommendation.kind === "practice" ? "Open Practice Centre" : reviewAction ? "Add review to today" : recommendation.kind === "continue-topic" ? "Continue topic" : "Add to today's plan"} <span aria-hidden="true">↗</span>
          </button>
          {recommendation.kind === "planned-task" ? <>
            <button type="button" onClick={async()=>{setActionMessage("");const savedMinutes=await onShortenTask(recommendation.taskId,15);setActionMessage(savedMinutes===null?"The task could not be updated.":savedMinutes===15?"Your task is now planned for 15 minutes.":"You have already logged "+savedMinutes+" minutes, so the planned duration cannot be reduced below that.");}}>Shorten to 15 min</button>
            <button type="button" onClick={()=>onEditTask(recommendation.taskId)}>Edit task</button>
            <button type="button" onClick={()=>{onDeferTask(recommendation.taskId);setExcludedTaskIds(current=>[...current,recommendation.taskId]);}}>Tomorrow</button>
            <button type="button" onClick={()=>setExcludedTaskIds(current=>[...current,recommendation.taskId])}>Skip today</button>
          </> : sourceTopic ? <>
            <button type="button" onClick={()=>onAddRecommendation(sourceTopic,15,recommendation.reason,today,"15-min focus: "+sourceTopic.name)}>15-min version</button>
            <button type="button" onClick={()=>onOpenTopic(sourceTopic)}>Open study space</button>
            <button type="button" onClick={()=>{onAddRecommendation(sourceTopic,suggestedMinutes,recommendation.reason,addDateDays(today,1),"Deferred: "+sourceTopic.name);setExcludedTopicIds(current=>[...current,sourceTopic.id]);}}>Tomorrow</button>
            <button type="button" onClick={()=>setExcludedTopicIds(current=>[...current,sourceTopic.id])}>Swap topic</button>
            <button type="button" onClick={()=>setExcludedTopicIds(current=>[...current,sourceTopic.id])}>Skip</button>
          </> : null}
        </div>
        {actionMessage && <p className="today-guide-footnote" role="status">{actionMessage}</p>}
      </div>
      <div className="today-guide-details">
        <GuideAction label="TODAY'S COMMITMENTS">
          <strong>{unfinishedTodayCount} unfinished task{unfinishedTodayCount === 1 ? "" : "s"}</strong>
          <small>{remainingPlannedMinutes ? `${remainingPlannedMinutes} min still planned` : "No unfinished work is scheduled."}{loggedMinutes ? ` · ${loggedMinutes} min recorded` : ""}</small>
          {completedWithoutTimeCount > 0 && <small>{completedWithoutTimeCount} completed task{completedWithoutTimeCount === 1 ? " has" : "s have"} no saved time record.</small>}
        </GuideAction>
        <GuideAction label="TIME BUDGET">
          <strong>{remaining} min available</strong>
          <small>After remaining task estimates and saved session minutes. Planned time is an estimate, not completed study.</small>
        </GuideAction>
        <GuideAction label="REVISION QUEUE">
          <strong>{dueCount} due now</strong>
          <small>Reviews are reminders to retrieve and check what you remember.</small>
        </GuideAction>
      </div>
      <p className="today-guide-footnote">Task completion is self-marked. Saved focus minutes record elapsed timer time, not proof of attention; submitted answers and revision reviews are tracked separately. None of these signals alone proves mastery.</p>
    </section>
  );
}
