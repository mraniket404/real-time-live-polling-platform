
import { BadRequestException } from '@nestjs/common';
import { CreatePollDto } from '../dto/create-poll.dto';
import { PollType } from '../enums/poll-type.enum';
import { validatePollConfiguration } from './poll-validation.util';

describe('validatePollConfiguration', () => {
  const createChoicePoll = (
    overrides: Partial<CreatePollDto> = {},
  ): CreatePollDto => ({
    question: 'Which language do you prefer?',
    type: PollType.SINGLE_CHOICE,
    options: [
      { text: 'JavaScript' },
      { text: 'Java' },
    ],
    ...overrides,
  });

  describe('Single-choice polls', () => {
    it('should accept a valid single-choice poll', () => {
      expect(() =>
        validatePollConfiguration(createChoicePoll()),
      ).not.toThrow();
    });

    it('should reject fewer than two options', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: [{ text: 'JavaScript' }],
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject more than ten options', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: Array.from(
              { length: 11 },
              (_, index) => ({
                text: `Option ${index + 1}`,
              }),
            ),
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject duplicate options', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: [
              { text: 'JavaScript' },
              { text: 'JavaScript' },
            ],
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject case-insensitive duplicate options', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: [
              { text: 'JavaScript' },
              { text: 'javascript' },
            ],
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject duplicate options containing whitespace', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: [
              { text: 'JavaScript' },
              { text: ' JavaScript ' },
            ],
          }),
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('Multiple-choice polls', () => {
    it('should accept a valid multiple-choice poll', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            type: PollType.MULTIPLE_CHOICE,
          }),
        ),
      ).not.toThrow();
    });

    it('should reject a poll without options', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            type: PollType.MULTIPLE_CHOICE,
            options: [],
          }),
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('Rating polls', () => {
    const createRatingPoll = (
      overrides: Partial<CreatePollDto> = {},
    ): CreatePollDto => ({
      question: 'Rate the session',
      type: PollType.RATING,
      ratingMin: 1,
      ratingMax: 5,
      ...overrides,
    });

    it('should accept a valid rating poll', () => {
      expect(() =>
        validatePollConfiguration(createRatingPoll()),
      ).not.toThrow();
    });

    it('should reject a missing minimum rating', () => {
      expect(() =>
        validatePollConfiguration(
          createRatingPoll({
            ratingMin: undefined,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject a missing maximum rating', () => {
      expect(() =>
        validatePollConfiguration(
          createRatingPoll({
            ratingMax: undefined,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject equal rating values', () => {
      expect(() =>
        validatePollConfiguration(
          createRatingPoll({
            ratingMin: 5,
            ratingMax: 5,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject an invalid rating range', () => {
      expect(() =>
        validatePollConfiguration(
          createRatingPoll({
            ratingMin: 5,
            ratingMax: 1,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject options in rating polls', () => {
      expect(() =>
        validatePollConfiguration(
          createRatingPoll({
            options: [{ text: 'Good' }],
          }),
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('Short-text polls', () => {
    it('should accept a valid short-text poll', () => {
      expect(() =>
        validatePollConfiguration({
          question: 'What did you learn today?',
          type: PollType.SHORT_TEXT,
        }),
      ).not.toThrow();
    });

    it('should reject options in short-text polls', () => {
      expect(() =>
        validatePollConfiguration({
          question: 'What did you learn today?',
          type: PollType.SHORT_TEXT,
          options: [{ text: 'JavaScript' }],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject rating values in short-text polls', () => {
      expect(() =>
        validatePollConfiguration({
          question: 'What did you learn today?',
          type: PollType.SHORT_TEXT,
          ratingMin: 1,
          ratingMax: 5,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('Quiz configuration', () => {
    it('should accept a valid single-choice quiz', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: true,
            points: 10,
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java', isCorrect: false },
            ],
          }),
        ),
      ).not.toThrow();
    });

    it('should reject a quiz with zero points', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: true,
            points: 0,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject a quiz without points', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: true,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject points in non-quiz polls', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: false,
            points: 10,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject correct answers in non-quiz polls', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java' },
            ],
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject a single-choice quiz without a correct answer', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: true,
            points: 10,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject multiple correct answers in a single-choice quiz', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            isQuiz: true,
            points: 10,
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java', isCorrect: true },
            ],
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should accept multiple correct answers in a multiple-choice quiz', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            type: PollType.MULTIPLE_CHOICE,
            isQuiz: true,
            points: 10,
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java', isCorrect: true },
              { text: 'HTML', isCorrect: false },
            ],
          }),
        ),
      ).not.toThrow();
    });

    it('should reject a multiple-choice quiz without correct answers', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            type: PollType.MULTIPLE_CHOICE,
            isQuiz: true,
            points: 10,
          }),
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject quiz mode for rating polls', () => {
      expect(() =>
        validatePollConfiguration({
          question: 'Rate the session',
          type: PollType.RATING,
          isQuiz: true,
          points: 10,
          ratingMin: 1,
          ratingMax: 5,
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject quiz mode for short-text polls', () => {
      expect(() =>
        validatePollConfiguration({
          question: 'Explain JavaScript',
          type: PollType.SHORT_TEXT,
          isQuiz: true,
          points: 10,
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject rating values in choice polls', () => {
      expect(() =>
        validatePollConfiguration(
          createChoicePoll({
            ratingMin: 1,
            ratingMax: 5,
          }),
        ),
      ).toThrow(BadRequestException);
    });
  });
});
