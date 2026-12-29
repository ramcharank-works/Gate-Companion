export type MentorTopicStatus = "not_started" | "learning" | "completed";
export interface MentorTopic { id: string; name: string; subjectName: string; status: MentorTopicStatus; confidence: number | null }
export interface MentorAttempt { questionId: string; topicId: string; isCorrect: boolean; answeredAt: string }
export interface MentorRevision { topicId: string; dueDate: string; reviewCount: number; status: "scheduled" | "completed" }
export interface MentorTask { topicId: string | null; title: string; scheduledDate: string; status: string; estimatedMinutes: number | null; actualMinutes: number | null }
export interface MentorPrerequisite { topicId: string; prerequisiteTopicId: string; relationshipType: "strong" | "recommended" }
export interface MentorInputs { today: string; dailyMinutes: number; topics: MentorTopic[]; attempts: MentorAttempt[]; revisions: MentorRevision[]; tasks: MentorTask[]; prerequisites: MentorPrerequisite[] }
export interface TopicEvidence { topic: MentorTopic; attempts: number; correct: number; accuracy: number | null; questionEvidence: { questionId: string; isCorrect: boolean; answeredAt: string }[]; dueRevision: boolean; foundation: boolean; priority: number; reason: string }
export interface AdaptiveStudyAction { topicId: string; title: string; minutes: number; reason: string }
export interface StudyDiagnosis { evidenceWindow: number; checkedAnswers: number; weakTopics: TopicEvidence[]; dueTopics: TopicEvidence[]; nextActions: TopicEvidence[]; plan: AdaptiveStudyAction[]; committedMinutes: number; availableMinutes: number; bufferMinutes: number; remainingMinutes: number }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function buildStudyDiagnosis(input: MentorInputs): StudyDiagnosis {
  const topicById = new Map(input.topics.map(topic => [topic.id, topic]));
  const latestByQuestion = new Map<string, MentorAttempt>();
  for (const attempt of input.attempts.slice(0, 200)) {
    if (!topicById.has(attempt.topicId)) continue;
    const key = attempt.questionId || attempt.topicId + ":" + attempt.answeredAt;
    const previous = latestByQuestion.get(key);
    if (!previous || Date.parse(attempt.answeredAt) > Date.parse(previous.answeredAt)) latestByQuestion.set(key, attempt);
  }
  const attemptStats = new Map<string, { total: number; correct: number; questionEvidence: { questionId: string; isCorrect: boolean; answeredAt: string }[] }>();
  for (const attempt of latestByQuestion.values()) {
    const stats = attemptStats.get(attempt.topicId) ?? { total: 0, correct: 0, questionEvidence: [] };
    stats.total += 1;
    if (attempt.isCorrect) stats.correct += 1;
    stats.questionEvidence.push({ questionId: attempt.questionId, isCorrect: attempt.isCorrect, answeredAt: attempt.answeredAt });
    attemptStats.set(attempt.topicId, stats);
  }
  const dueIds = new Set(input.revisions.filter(item => item.status === "scheduled" && item.dueDate <= input.today).map(item => item.topicId));
  const todayTasks = input.tasks.filter(task => task.scheduledDate === input.today && task.status !== "cancelled");
  const alreadyScheduled = new Set(todayTasks.map(task => task.topicId).filter((id): id is string => Boolean(id)));
  const committedMinutes = todayTasks.reduce((sum, task) => {
    const estimate = Math.max(0, task.estimatedMinutes ?? 0);
    const actual = Math.max(0, task.actualMinutes ?? 0);
    if (task.status === "completed") return sum + (task.actualMinutes ?? task.estimatedMinutes ?? 0);
    if (task.status === "in_progress" || task.status === "paused") return sum + Math.max(0, estimate - actual);
    return sum + estimate;
  }, 0);
  const evidence: TopicEvidence[] = input.topics.map(topic => {
    const stats = attemptStats.get(topic.id) ?? { total: 0, correct: 0, questionEvidence: [] };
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
        reason = stats.correct + " of " + stats.total + " recent unique checked questions were correct. Revisit the concepts behind the missed answers.";
      } else if (accuracy >= 0.8) {
        priority = Math.max(priority, 30);
        reason = stats.correct + " of " + stats.total + " recent unique checked questions were correct. Try a slightly harder retrieval check.";
      }
    }
    if (dueRevision) {
      priority = Math.max(priority, 100);
      reason = "A scheduled spaced-revision item is due. Review it before adding more new material.";
    }
    return { topic, attempts: stats.total, correct: stats.correct, accuracy, questionEvidence: [...stats.questionEvidence].sort((a, b) => Date.parse(b.answeredAt) - Date.parse(a.answeredAt)), dueRevision, foundation: false, priority, reason };
  });
  const evidenceById = new Map(evidence.map(item => [item.topic.id, item]));
  const targetEvidence = evidence.filter(item => item.topic.status === "learning" || (item.attempts >= 3 && item.accuracy !== null && item.accuracy < 0.6));
  for (const target of targetEvidence) {
    for (const link of input.prerequisites.filter(item => item.topicId === target.topic.id)) {
      const foundation = evidenceById.get(link.prerequisiteTopicId);
      if (!foundation || foundation.topic.status === "completed") continue;
      const priority = link.relationshipType === "strong" ? 94 : 72;
      if (priority > foundation.priority) {
        foundation.priority = priority;
        foundation.foundation = true;
        foundation.reason = (link.relationshipType === "strong" ? "A reviewed strong foundation" : "A reviewed helpful foundation") + " for " + target.topic.name + " is not yet marked studied. Strengthen this prerequisite first.";
      }
    }
  }
  const eligible = evidence.filter(item => !alreadyScheduled.has(item.topic.id));
  const sort = (a: TopicEvidence, b: TopicEvidence) => b.priority - a.priority || a.topic.subjectName.localeCompare(b.topic.subjectName) || a.topic.name.localeCompare(b.topic.name);
  const weakTopics = evidence.filter(item => item.attempts >= 3 && item.attempts - item.correct >= 2 && (item.accuracy ?? 1) < 0.6).sort(sort);
  const dueTopics = evidence.filter(item => item.dueRevision).sort(sort);
  const nextActions = eligible.sort(sort).slice(0, 5);
  const dailyTarget = clamp(Math.floor(input.dailyMinutes || 0), 0, 600);
  const availableMinutes = Math.max(0, dailyTarget - committedMinutes);
  const selected = nextActions.slice(0, Math.min(3, nextActions.length));
  // Keep a small, visible buffer free instead of turning the whole daily budget into tasks.
  const bufferMinutes = availableMinutes >= 15
    ? Math.min(15, Math.max(5, Math.floor((availableMinutes * 0.2) / 5) * 5))
    : 0;
  let planningMinutes = Math.max(0, availableMinutes - bufferMinutes);
  const plan: AdaptiveStudyAction[] = [];
  for (let index = 0; index < selected.length && planningMinutes >= 5; index += 1) {
    const slotsLeft = selected.length - index;
    const evenShare = Math.floor((planningMinutes / slotsLeft) / 5) * 5;
    const remainder = planningMinutes - evenShare * slotsLeft;
    const minutes = Math.min(60, evenShare + (remainder >= 5 ? 5 : 0));
    if (minutes < 5) break;
    const item = selected[index];
    const title = item.dueRevision ? "Revise: " + item.topic.name : item.foundation ? "Build foundation: " + item.topic.name : item.attempts >= 3 && (item.accuracy ?? 1) < 0.6 ? "Strengthen: " + item.topic.name : item.topic.status === "learning" ? "Continue: " + item.topic.name : "Study: " + item.topic.name;
    plan.push({ topicId: item.topic.id, title, minutes, reason: item.reason });
    planningMinutes -= minutes;
  }
  const plannedMinutes = plan.reduce((sum, item) => sum + item.minutes, 0);
  const remainingMinutes = Math.max(0, availableMinutes - plannedMinutes);
  return { evidenceWindow: Math.min(200, input.attempts.length), checkedAnswers: [...attemptStats.values()].reduce((sum, item) => sum + item.total, 0), weakTopics, dueTopics, nextActions, plan, committedMinutes: Math.round(committedMinutes), availableMinutes, bufferMinutes, remainingMinutes };
}
