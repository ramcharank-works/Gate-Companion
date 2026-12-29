export type PracticeAttemptEvidence = {
  question_id: string;
  is_correct: boolean;
  answered_at: string;
};

export type PracticeReviewSets<T extends { id: string }> = {
  all: T[];
  incorrect: T[];
  bookmarked: T[];
};

/**
 * Build focused review sets using the latest saved answer per question.
 * A question leaves the mistake queue after the student later answers it
 * correctly; older mistakes do not permanently label it as weak.
 */
export function buildPracticeReviewSets<T extends { id: string }>(
  questions: T[],
  attempts: PracticeAttemptEvidence[],
  bookmarkedIds: readonly string[],
): PracticeReviewSets<T> {
  const latestByQuestion = new Map<string, PracticeAttemptEvidence>();

  for (const attempt of attempts) {
    const previous = latestByQuestion.get(attempt.question_id);
    const attemptTime = Date.parse(attempt.answered_at);
    const previousTime = previous ? Date.parse(previous.answered_at) : Number.NEGATIVE_INFINITY;

    if (!previous || (Number.isFinite(attemptTime) && attemptTime > previousTime)) {
      latestByQuestion.set(attempt.question_id, attempt);
    }
  }

  const incorrectIds = new Set(
    [...latestByQuestion.values()]
      .filter((attempt) => !attempt.is_correct)
      .map((attempt) => attempt.question_id),
  );
  const bookmarked = new Set(bookmarkedIds);

  return {
    all: questions,
    incorrect: questions.filter((question) => incorrectIds.has(question.id)),
    bookmarked: questions.filter((question) => bookmarked.has(question.id)),
  };
}
