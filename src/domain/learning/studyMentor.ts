export type MentorTopicStatus = "not_started" | "learning" | "completed";
export interface MentorTopic {
  id: string;
  name: string;
  subjectName: string;
  status: MentorTopicStatus;
  confidence: number | null;
}
export interface MentorAttempt { topicId: string; isCorrect: boolean; answeredAt: string }
export interface MentorRevision { topicId: string; dueDate: string; reviewCount: number }
export interface MentorTask { topicId: string | null; title: string; scheduledDate: string; status: string; estimatedMinutes: number | null }
export interface MentorInputs {
  today: string;
  dailyMinutes: number;
  topics: MentorTopic[];
  attempts: MentorAttempt[];
  revisions: MentorRevision[];
  tasks: MentorTask[];
}
export interface TopicEvidence {
  topic: MentorTopic;
  attempts: number;
  correct: number;
  accuracy: number | null;
  dueRevision: boolean;
  priority: number;
  reason: string;
}
export interface AdaptiveStudyAction {
  topicId: string;
  title: string;
  minutes: number;
  reason: string;
}
export interface StudyDiagnosis {
  evidenceWindow: number;
  checkedAnswers: number;
  weakTopics: TopicEvidence[];
  dueTopics: TopicEvidence[];
  nextActions: TopicEvidence[];
  plan: AdaptiveStudyAction[];
  remainingMinutes: number;
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function buildStudyDiagnosis(input: MentorInputs): StudyDiagnosis {
  const topicById = new Map(input.topics.map(topic => [topic.id, topic]));
  const attemptStats = new Map<string, { total: number; correct: number }>();
  for (const attempt of input.attempts.slice(0, 200)) {
    if (!topicById.has(attempt.topicId)) continue;
    const stats = attemptStats.get(attempt.topicId) ?? { total: 0, correct: 0 };
    stats.total += 1;
    if (attempt.isCorrect) stats.correct += 1;
    attemptStats.set(attempt.topicId, stats);
  }
  const dueIds = new Set(input.revisions.filter(item => item.dueDate <= input.today).map(item => item.topicId));
  const alreadyScheduled = new Set(input.tasks.filter(task => task.scheduledDate === input.today && !["completed", "cancelled"].includes(task.status)).map(task => task.topicId).filter((id): id is string => Boolean(id)));
  const evidence: TopicEvidence[] = input.topics.map(topic => {
    const stats = attemptStats.get(topic.id) ?? { total: 0, correct: 0 };
    const accuracy = stats.total ? stats.correct / stats.total : null;
    const dueRevision = dueIds.has(topic.id);
    const weak = stats.total >= 3 && stats.total - stats.correct >= 2 && (accuracy ?? 1) < 0.6;
    let priority = topic.status === "learning" ? 55 : topic.status === "not_started" ? 40 : 20;
    let reason = topic.status === "learning"
      ? "You have marked this topic as learning; continue with a focused session."
      : topic.status === "not_started"
        ? "This topic is not yet marked as started in your syllabus tracker."
        : "You marked this topic studied; a short retrieval check can test what you still remember.";
    if (accuracy !== null && stats.total >= 3) {
      if (weak) {
        priority = Math.max(priority, 85 + Math.round((1 - accuracy) * 10));
        reason = `${stats.correct} of ${stats.total} recent checked answers were correct. Revisit the concepts behind the missed answers.`;
      } else if (accuracy >= 0.8) {
        priority = Math.max(priority, 30);
        reason = `${stats.correct} of ${stats.total} recent checked answers were correct. Try a slightly harder retrieval check.`;
      }
    }
    if (dueRevision) {
      priority = Math.max(priority, 100);
      reason = "A saved spaced-revision item is due. Review it before adding more new material.";
    }
    return { topic, attempts: stats.total, correct: stats.correct, accuracy, dueRevision, priority, reason };
  });
  const eligible = evidence.filter(item => !alreadyScheduled.has(item.topic.id));
  const sort = (a: TopicEvidence, b: TopicEvidence) => b.priority - a.priority || a.topic.subjectName.localeCompare(b.topic.subjectName) || a.topic.name.localeCompare(b.topic.name);
  const weakTopics = evidence.filter(item => item.attempts >= 3 && item.attempts - item.correct >= 2 && (item.accuracy ?? 1) < 0.6).sort(sort);
  const dueTopics = evidence.filter(item => item.dueRevision).sort(sort);
  const nextActions = eligible.sort(sort).slice(0, 5);
  const budget = clamp(Math.floor(input.dailyMinutes || 0), 0, 600);
  const selected = nextActions.slice(0, Math.min(3, nextActions.length));
  const perAction = selected.length ? Math.max(5, Math.floor((budget / selected.length) / 5) * 5) : 0;
  let remainingMinutes = budget;
  const plan: AdaptiveStudyAction[] = [];
  for (const item of selected) {
    if (remainingMinutes < 5) break;
    const minutes = Math.min(perAction, remainingMinutes);
    plan.push({
      topicId: item.topic.id,
      title: item.dueRevision ? `Revise: ${item.topic.name}` : item.attempts >= 3 && (item.accuracy ?? 1) < 0.6 ? `Strengthen: ${item.topic.name}` : item.topic.status === "learning" ? `Continue: ${item.topic.name}` : `Study: ${item.topic.name}`,
      minutes,
      reason: item.reason,
    });
    remainingMinutes -= minutes;
  }
  return {
    evidenceWindow: Math.min(200, input.attempts.length),
    checkedAnswers: [...attemptStats.values()].reduce((sum, item) => sum + item.total, 0),
    weakTopics,
    dueTopics,
    nextActions,
    plan,
    remainingMinutes,
  };
}
