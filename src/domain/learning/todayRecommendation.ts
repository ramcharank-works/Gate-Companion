export type TopicStatus = "not_started" | "learning" | "completed";

export type LearningTopic = {
  id: string;
  name: string;
  subjectName: string;
  status: TopicStatus;
  estimatedMinutes?: number | null;
  confidence?: number | null;
};

export type PlannedStudyTask = {
  id: string;
  title: string;
  topicId: string | null;
  scheduledDate: string;
  estimatedMinutes: number | null;
  status: "pending" | "in_progress" | "paused" | "completed" | "cancelled";
  isPinned?: boolean;
  isUserEdited?: boolean;
};

export type TopicPrerequisite = { topicId: string; prerequisiteTopicId: string; relationshipType: "strong" | "recommended" };

export type DueRevision = {
  id: string;
  topicId: string;
  dueAt: string;
};

export type TodayRecommendation =
  | { kind: "planned-task"; title: string; taskId: string; topicId: string | null; taskStatus: "pending" | "in_progress" | "paused"; durationMinutes: number | null; reason: string }
  | { kind: "revision"; topic: LearningTopic; revisionId: string; durationMinutes: number; reason: string }
  | { kind: "review-weak-topic" | "review-confidence"; topic: LearningTopic; durationMinutes: number; reason: string }
  | { kind: "prerequisite"; topic: LearningTopic; targetTopic: LearningTopic; durationMinutes: number; reason: string }
  | { kind: "continue-topic" | "start-topic"; topic: LearningTopic; durationMinutes: number; reason: string }
  | { kind: "practice"; durationMinutes: number; reason: string };

export type TodayRecommendationInput = {
  today: string;
  dailyAvailableMinutes: number;
  topics: LearningTopic[];
  tasks: PlannedStudyTask[];
  revisions: DueRevision[];
  prerequisites?: TopicPrerequisite[];
  weakTopicIds?: string[];
  timezone?: string;
  excludedTopicIds?: string[];
  excludedTaskIds?: string[];
};

const DEFAULT_TOPIC_MINUTES = 30;
const DEFAULT_REVISION_MINUTES = 15;

function dateInTimezone(dateTime: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(dateTime));
}

function isDue(dateTime: string, today: string, timezone: string): boolean {
  return dateInTimezone(dateTime, timezone) <= today;
}

/**
 * Chooses one explainable next action. Student commitments and due reviews
 * come first, followed by recent weakness/confidence evidence, active learning,
 * source-backed foundations and new coverage. This never writes student data.
 */
export function recommendToday(input: TodayRecommendationInput): TodayRecommendation {
  const { today, dailyAvailableMinutes } = input;
  const timezone = input.timezone ?? "Asia/Kolkata";
  const minutes = Math.max(0, Math.floor(dailyAvailableMinutes));
  const todayCandidates = input.tasks.filter(
    (task) => task.scheduledDate === today && task.status !== "completed" && task.status !== "cancelled" && !input.excludedTaskIds?.includes(task.id),
  );
  const todayTask = todayCandidates.find((task) => task.status === "in_progress")
    ?? todayCandidates.find((task) => task.status === "paused")
    ?? todayCandidates.find((task) => task.status === "pending" && task.isPinned)
    ?? todayCandidates.find((task) => task.status === "pending");

  if (todayTask) {
    return {
      kind: "planned-task",
      title: todayTask.title,
      taskId: todayTask.id,
      topicId: todayTask.topicId,
      taskStatus: todayTask.status as "pending" | "in_progress" | "paused",
      durationMinutes: Math.min(todayTask.estimatedMinutes ?? minutes, minutes),
      reason: todayTask.status === "in_progress"
        ? "You already started this task. Continue it before opening another task."
        : todayTask.status === "paused"
          ? "This task is paused. Resume it when you are ready, or move it to a better time."
          : "You already committed to this work today. Keep your own plan in control before adding more study.",
    };
  }

  const topicById = new Map(input.topics.map((topic) => [topic.id, topic]));
  const dueRevision = input.revisions
    .filter((revision) => isDue(revision.dueAt, today, timezone) && topicById.has(revision.topicId) && !input.excludedTopicIds?.includes(revision.topicId))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0];

  if (dueRevision) {
    const topic = topicById.get(dueRevision.topicId)!;
    return {
      kind: "revision",
      topic,
      revisionId: dueRevision.id,
      durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
      reason: "This topic is due for a review. Revisit it and check what you can recall before looking at your notes.",
    };
  }

  const weakTopic = input.topics.find((topic) => input.weakTopicIds?.includes(topic.id) && !input.excludedTopicIds?.includes(topic.id));
  if (weakTopic) {
    return {
      kind: "review-weak-topic",
      topic: weakTopic,
      durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
      reason: "Recent checked answers show this topic may need another look. Revisit the concept, then try a fresh question.",
    };
  }

  const lowConfidenceTopic = input.topics.find((topic) => topic.confidence != null && topic.confidence <= 2 && topic.status !== "not_started" && !input.excludedTopicIds?.includes(topic.id));
  if (lowConfidenceTopic) {
    return {
      kind: "review-confidence",
      topic: lowConfidenceTopic,
      durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
      reason: "You marked your confidence in this topic as low. A short recall session may help you identify what needs attention.",
    };
  }

  const activeTopic = input.topics.find((topic) => topic.status === "learning" && !input.excludedTopicIds?.includes(topic.id));
  if (activeTopic) {
    const foundation = (input.prerequisites ?? [])
      .filter((item) => item.topicId === activeTopic.id)
      .map((item) => ({ item, topic: topicById.get(item.prerequisiteTopicId) }))
      .filter(({ topic }) => topic && topic.status !== "completed" && !input.excludedTopicIds?.includes(topic.id))
      .sort((a, b) => (a.item.relationshipType === "strong" ? 0 : 1) - (b.item.relationshipType === "strong" ? 0 : 1))[0];
    if (foundation?.topic) {
      return {
        kind: "prerequisite",
        topic: foundation.topic,
        targetTopic: activeTopic,
        durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
        reason: (foundation.item.relationshipType === "strong" ? "A strong foundation" : "A recommended foundation") + " for " + activeTopic.name + " is " + foundation.topic.name + ". This is guidance, not a blocker.",
      };
    }
    return {
      kind: "continue-topic",
      topic: activeTopic,
      durationMinutes: Math.min(activeTopic.estimatedMinutes ?? DEFAULT_TOPIC_MINUTES, minutes),
      reason: "You have already started this topic. Continue it before opening too many new topics.",
    };
  }

  const nextTopic = input.topics.find((topic) => topic.status === "not_started" && !input.excludedTopicIds?.includes(topic.id));
  if (nextTopic) {
    const foundation = (input.prerequisites ?? [])
      .filter((item) => item.topicId === nextTopic.id)
      .map((item) => ({ item, topic: topicById.get(item.prerequisiteTopicId) }))
      .filter(({ topic }) => topic && topic.status !== "completed" && !input.excludedTopicIds?.includes(topic.id))
      .sort((a, b) => (a.item.relationshipType === "strong" ? 0 : 1) - (b.item.relationshipType === "strong" ? 0 : 1))[0];
    if (foundation?.topic) {
      return {
        kind: "prerequisite",
        topic: foundation.topic,
        targetTopic: nextTopic,
        durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
        reason: (foundation.item.relationshipType === "strong" ? "A strong foundation" : "A recommended foundation") + " for " + nextTopic.name + " is " + foundation.topic.name + ". This is guidance, not a blocker.",
      };
    }
    return {
      kind: "start-topic",
      topic: nextTopic,
      durationMinutes: Math.min(nextTopic.estimatedMinutes ?? DEFAULT_TOPIC_MINUTES, minutes),
      reason: "This is the next unstarted topic in your current syllabus. Begin with the core idea, then work through an example.",
    };
  }

  return {
    kind: "practice",
    durationMinutes: Math.min(DEFAULT_REVISION_MINUTES, minutes),
    reason: "Your current syllabus topics are marked as studied. Use a short practice check or revision to test what you can recall; coverage is not proof of mastery.",
  };
}
