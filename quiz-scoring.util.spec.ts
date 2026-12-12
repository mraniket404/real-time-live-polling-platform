
import { calculateQuizScore } from './quiz-scoring.util';

describe('calculateQuizScore', () => {
  it.each([
    [true, ['A'], ['A'], 10],
    [true, ['B'], ['A'], 0],
    [true, ['A', 'C'], ['A', 'C'], 10],
    [true, ['C', 'A'], ['A', 'C'], 10],
    [true, ['A'], ['A', 'C'], 0],
    [true, ['A', 'B', 'C'], ['A', 'C'], 0],
    [true, ['A', 'A'], ['A'], 0],
    [true, [], ['A'], 0],
    [true, [], [], 0],
    [false, ['A'], ['A'], 0],
  ])(
    'calculates score for quiz=%s selected=%j correct=%j',
    (isQuiz, selectedOptionIds, correctOptionIds, expected) => {
      expect(
        calculateQuizScore({
          isQuiz,
          points: 10,
          selectedOptionIds,
          correctOptionIds,
        }),
      ).toBe(expected);
    },
  );
});
