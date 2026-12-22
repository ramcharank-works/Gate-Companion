export type PlanTopic = {
  id: string;
  name: string;
  status: "not_started" | "learning" | "completed";
};

export type PlanRevision = {
  id: string;
  topicId: string;
  dueAt: string;
  status: "scheduled" | "completed";
};

export type TopicPrerequisite = { topicId:string; prerequisiteTopicId:string; relationshipType:"strong"|"recommended" };

export type ExistingPlanTask = {
  topicId: string | null;
  scheduledDate: string;
  estimatedMinutes: number | null;
  status: "pending" | "in_progress" | "paused" | "completed" | "cancelled";
  actualMinutes?: number | null;
};

export type GeneratedPlanTask = {
  title: string;
  topicId: string;
  scheduledDate: string;
  estimatedMinutes: number;
  kind: "revision" | "learning" | "practice";
  generationKey: string;
  recommendationReason: string;
};

export type SevenDayPlanInput = {
  startDate: string;
  dailyAvailableMinutes: number;
  topics: PlanTopic[];
  revisions: PlanRevision[];
  existingTasks: ExistingPlanTask[];
  prerequisites?: TopicPrerequisite[];
  timezone?: string;
};

function dateInTimezone(dateTime: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(dateTime));
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/**
 * Builds a conservative seven-day plan around existing commitments.
 * It never schedules more estimated minutes than the student's daily budget,
 * excludes cancelled work, and does not repeat a topic within this plan.
 */
export function buildSevenDayPlan(input: SevenDayPlanInput): GeneratedPlanTask[] {
  const budget = Math.max(0, Math.floor(input.dailyAvailableMinutes));
  const timezone = input.timezone ?? "Asia/Kolkata";
  if (budget < 5) return [];

  const generated: GeneratedPlanTask[] = [];
  const scheduledTopicIds = new Set<string>();
  const scheduledRevisionIds = new Set<string>();
  const weekEnd = addDays(input.startDate, 6);
  const existingWeekTasks = input.existingTasks.filter(
    (task) => task.status !== "cancelled" && task.scheduledDate >= input.startDate && task.scheduledDate <= weekEnd,
  );
  const alreadyCommittedTopicIds = new Set(
    existingWeekTasks.map((task) => task.topicId).filter((id): id is string => Boolean(id)),
  );
  const topicById = new Map(input.topics.map((topic) => [topic.id, topic]));
  const prerequisitePriority = new Map<string, number>();
  for (const item of input.prerequisites ?? []) {
    if (topicById.get(item.topicId)?.status === "completed") continue;
    if (topicById.get(item.prerequisiteTopicId)?.status === "completed" || alreadyCommittedTopicIds.has(item.prerequisiteTopicId)) continue;
    const weight = item.relationshipType === "strong" ? 2 : 1;
    prerequisitePriority.set(item.prerequisiteTopicId, Math.max(weight, prerequisitePriority.get(item.prerequisiteTopicId) ?? 0));
  }
  const orderedTopics = input.topics
    .filter((topic) => topic.status !== "completed" && !alreadyCommittedTopicIds.has(topic.id))
    .slice()
    .sort((a, b) => {
      const foundationPriority = (prerequisitePriority.get(b.id) ?? 0) - (prerequisitePriority.get(a.id) ?? 0);
      if (foundationPriority !== 0) return foundationPriority;
      return (a.status === "learning" ? 0 : 1) - (b.status === "learning" ? 0 : 1);
    });

  const orderedRevisions = input.revisions
    .filter((revision) => revision.status === "scheduled")
    .slice()
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    const scheduledDate = addDays(input.startDate, dayIndex);
    const dayCommitments = input.existingTasks.filter(
      (task) => task.scheduledDate === scheduledDate && task.status !== "cancelled",
    );
    let remaining = Math.max(
      0,
      budget - dayCommitments.reduce((sum, task) => {
        const used = task.status === "completed" ? (task.actualMinutes ?? task.estimatedMinutes ?? 0) : (task.estimatedMinutes ?? 0);
        return sum + Math.max(0, used);
      }, 0),
    );

    if (remaining >= 15) {
      let reviewsAdded = 0;
      for (const revision of orderedRevisions) {
        if (reviewsAdded >= 2 || remaining < 15) break;
        if (scheduledRevisionIds.has(revision.id) || dateInTimezone(revision.dueAt, timezone) > scheduledDate) continue;
        const topic = input.topics.find((candidate) => candidate.id === revision.topicId);
        if (!topic) {
          scheduledRevisionIds.add(revision.id);
          continue;
        }
        if (dayCommitments.some((task) => task.topicId === topic.id)) continue;

        generated.push({
          title: `Review and recall: ${topic.name}`,
          topicId: topic.id,
          scheduledDate,
          estimatedMinutes: 15,
          kind: "revision",
          generationKey: scheduledDate + ":" + topic.id + ":revision:" + revision.id,
          recommendationReason: "Due review: revisit this topic and test recall before reading notes.",
        });
        scheduledRevisionIds.add(revision.id);
        scheduledTopicIds.add(topic.id);
        remaining -= 15;
        reviewsAdded += 1;
      }
    }

    if (remaining < 15) continue;
    const topic = orderedTopics.find(
      (candidate) => !scheduledTopicIds.has(candidate.id) &&
        !dayCommitments.some((task) => task.topicId === candidate.id),
    );
    if (!topic) continue;

    if (remaining >= 25) {
      const learningMinutes = Math.max(15, Math.floor((remaining * 0.65) / 5) * 5);
      const safeLearningMinutes = Math.min(remaining - 5, learningMinutes);
      const practiceMinutes = remaining - safeLearningMinutes;
      generated.push({
        title: `Learn and understand: ${topic.name}`,
        topicId: topic.id,
        scheduledDate,
        estimatedMinutes: safeLearningMinutes,
        kind: "learning",
        generationKey: scheduledDate + ":" + topic.id + ":learning",
        recommendationReason: topic.status === "learning" ? "Continue a topic already in progress." : "Start the next unstarted topic in the active syllabus.",
      });
      if (practiceMinutes >= 5) {
        generated.push({
          title: `Practise and recall: ${topic.name}`,
          topicId: topic.id,
          scheduledDate,
          estimatedMinutes: practiceMinutes,
          kind: "practice",
          generationKey: scheduledDate + ":" + topic.id + ":practice",
          recommendationReason: "Apply the concept with a short practice and recall block.",
        });
      }
    } else {
      generated.push({
        title: `Focused study: ${topic.name}`,
        topicId: topic.id,
        scheduledDate,
        estimatedMinutes: remaining,
        kind: "learning",
        generationKey: scheduledDate + ":" + topic.id + ":learning",
        recommendationReason: "Use a short focused block that fits the remaining daily time.",
      });
    }
    scheduledTopicIds.add(topic.id);
  }

  return generated;
}
