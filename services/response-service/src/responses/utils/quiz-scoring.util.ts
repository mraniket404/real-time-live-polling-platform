export interface QuizScoringInput {
  isQuiz: boolean;
  points: number;
  selectedOptionIds: readonly string[];
  correctOptionIds: readonly string[];
}
export function calculateQuizScore(
  input: QuizScoringInput,
): number {
  if (!input.isQuiz) {
    return 0;
  }
  const selected = new Set(input.selectedOptionIds);
  const correct = new Set(input.correctOptionIds);
  if (
    correct.size === 0 ||
    selected.size !== correct.size ||
    selected.size !== input.selectedOptionIds.length
  ) {
    return 0;
  }
  const isCorrect = [...selected].every(
    (id) => correct.has(id),
  );
  return isCorrect ? input.points : 0;
}
