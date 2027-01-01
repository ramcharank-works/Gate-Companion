export type TopicQuestionAttempt = {
  questionId: string;
  topicId: string;
  isCorrect: boolean;
  answeredAt: string;
};

type TopicEvidence = { total: number; incorrect: number };

export function findWeakTopicIds(
  attempts: TopicQuestionAttempt[],
  minimumQuestions = 3,
  minimumIncorrect = 2,
  maximumAccuracy = 0.6,
): string[] {
  const latestByQuestion = new Map<string, TopicQuestionAttempt>();
  for (const attempt of attempts) {
    if (!attempt.questionId || !attempt.topicId) continue;
    const previous = latestByQuestion.get(attempt.questionId);
    const currentTime = Date.parse(attempt.answeredAt);
    const previousTime = previous ? Date.parse(previous.answeredAt) : Number.NEGATIVE_INFINITY;
    if (!previous || (Number.isFinite(currentTime) && (!Number.isFinite(previousTime) || currentTime > previousTime))) {
      latestByQuestion.set(attempt.questionId, attempt);
    }
  }

  const evidenceByTopic = new Map<string, TopicEvidence>();
  for (const attempt of latestByQuestion.values()) {
    const evidence = evidenceByTopic.get(attempt.topicId) ?? { total: 0, incorrect: 0 };
    evidence.total += 1;
    if (!attempt.isCorrect) evidence.incorrect += 1;
    evidenceByTopic.set(attempt.topicId, evidence);
  }

  return [...evidenceByTopic.entries()]
    .filter(([, evidence]) =>
      evidence.total >= minimumQuestions &&
      evidence.incorrect >= minimumIncorrect &&
      1 - evidence.incorrect / evidence.total < maximumAccuracy
    )
    .map(([topicId]) => topicId);
}
