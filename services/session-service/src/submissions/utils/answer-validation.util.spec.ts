
import { BadRequestException } from '@nestjs/common';

import {
  PollAnswerConfiguration,
  validatePollAnswer,
} from './answer-validation.util';

describe('Poll Answer Validation Utility', () => {
  const optionOne =
    'abcdef03-0000-4000-8000-000000000001';

  const optionTwo =
    'abcdef03-0000-4000-8000-000000000002';

  const optionThree =
    'abcdef03-0000-4000-8000-000000000003';

  const invalidOption =
    'abcdef03-0000-4000-8000-000000000099';

  const singleChoice: PollAnswerConfiguration = {
    type: 'SINGLE_CHOICE',
    ratingMin: null,
    ratingMax: null,
    optionIds: [optionOne, optionTwo, optionThree],
  };

  const multipleChoice: PollAnswerConfiguration = {
    ...singleChoice,
    type: 'MULTIPLE_CHOICE',
  };

  const ratingPoll: PollAnswerConfiguration = {
    type: 'RATING',
    ratingMin: 1,
    ratingMax: 5,
    optionIds: [],
  };

  const textPoll: PollAnswerConfiguration = {
    type: 'SHORT_TEXT',
    ratingMin: null,
    ratingMax: null,
    optionIds: [],
  };

  describe('Common answer validation', () => {
    it('should reject an empty answer', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {}),
      ).toThrow(BadRequestException);
    });

    it('should reject two answer types', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          optionIds: [optionOne],
          ratingValue: 4,
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject all three answer types', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          optionIds: [optionOne],
          ratingValue: 4,
          textAnswer: 'Good',
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('Single-choice polls', () => {
    it('should accept exactly one valid option', () => {
      expect(
        validatePollAnswer(singleChoice, {
          optionIds: [optionOne],
        }),
      ).toEqual({
        pollType: 'SINGLE_CHOICE',
        answer: {
          optionIds: [optionOne],
        },
      });
    });

    it('should reject multiple options', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          optionIds: [optionOne, optionTwo],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject an empty option array', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          optionIds: [],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject an option from another poll', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          optionIds: [invalidOption],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject a rating answer', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          ratingValue: 4,
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject a text answer', () => {
      expect(() =>
        validatePollAnswer(singleChoice, {
          textAnswer: 'Good',
        }),
      ).toThrow(BadRequestException);
    });

    it('should normalize uppercase UUIDs', () => {
      expect(
        validatePollAnswer(singleChoice, {
          optionIds: [optionOne.toUpperCase()],
        }),
      ).toEqual({
        pollType: 'SINGLE_CHOICE',
        answer: {
          optionIds: [optionOne],
        },
      });
    });
  });

  describe('Multiple-choice polls', () => {
    it('should accept one valid option', () => {
      expect(
        validatePollAnswer(multipleChoice, {
          optionIds: [optionOne],
        }),
      ).toEqual({
        pollType: 'MULTIPLE_CHOICE',
        answer: {
          optionIds: [optionOne],
        },
      });
    });

    it('should accept multiple valid options', () => {
      expect(
        validatePollAnswer(multipleChoice, {
          optionIds: [optionOne, optionTwo],
        }),
      ).toEqual({
        pollType: 'MULTIPLE_CHOICE',
        answer: {
          optionIds: [optionOne, optionTwo],
        },
      });
    });

    it('should accept all available options', () => {
      expect(
        validatePollAnswer(multipleChoice, {
          optionIds: [
            optionOne,
            optionTwo,
            optionThree,
          ],
        }),
      ).toEqual({
        pollType: 'MULTIPLE_CHOICE',
        answer: {
          optionIds: [
            optionOne,
            optionTwo,
            optionThree,
          ],
        },
      });
    });

    it('should reject empty options', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          optionIds: [],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject duplicate options', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          optionIds: [optionOne, optionOne],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject case-insensitive duplicates', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          optionIds: [
            optionOne,
            optionOne.toUpperCase(),
          ],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject an invalid option among valid options', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          optionIds: [optionOne, invalidOption],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject more than ten options', () => {
      const options = Array.from(
        { length: 11 },
        (_, index) => `option-${index}`,
      );

      expect(() =>
        validatePollAnswer(
          {
            ...multipleChoice,
            optionIds: options,
          },
          {
            optionIds: options,
          },
        ),
      ).toThrow(BadRequestException);
    });

    it('should reject a rating answer', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          ratingValue: 4,
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject a text answer', () => {
      expect(() =>
        validatePollAnswer(multipleChoice, {
          textAnswer: 'Good',
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('Rating polls', () => {
    it.each([1, 3, 5])(
      'should accept rating %i',
      (ratingValue) => {
        expect(
          validatePollAnswer(ratingPoll, {
            ratingValue,
          }),
        ).toEqual({
          pollType: 'RATING',
          answer: {
            ratingValue,
          },
        });
      },
    );

    it.each([0, -1, 6, 10, 2.5, NaN, Infinity])(
      'should reject invalid rating %s',
      (ratingValue) => {
        expect(() =>
          validatePollAnswer(ratingPoll, {
            ratingValue,
          }),
        ).toThrow(BadRequestException);
      },
    );

    it('should reject option answers', () => {
      expect(() =>
        validatePollAnswer(ratingPoll, {
          optionIds: [optionOne],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject text answers', () => {
      expect(() =>
        validatePollAnswer(ratingPoll, {
          textAnswer: 'Good',
        }),
      ).toThrow(BadRequestException);
    });

    it('should detect missing rating configuration', () => {
      expect(() =>
        validatePollAnswer(
          {
            ...ratingPoll,
            ratingMin: null,
          },
          {
            ratingValue: 3,
          },
        ),
      ).toThrow('Invalid poll rating configuration');
    });

    it('should detect invalid rating boundaries', () => {
      expect(() =>
        validatePollAnswer(
          {
            ...ratingPoll,
            ratingMin: 5,
            ratingMax: 1,
          },
          {
            ratingValue: 3,
          },
        ),
      ).toThrow('Invalid poll rating configuration');
    });
  });

  describe('Short-text polls', () => {
    it('should accept valid text', () => {
      expect(
        validatePollAnswer(textPoll, {
          textAnswer: 'Excellent session',
        }),
      ).toEqual({
        pollType: 'SHORT_TEXT',
        answer: {
          textAnswer: 'Excellent session',
        },
      });
    });

    it('should trim extra whitespace', () => {
      expect(
        validatePollAnswer(textPoll, {
          textAnswer: '  Excellent session  ',
        }),
      ).toEqual({
        pollType: 'SHORT_TEXT',
        answer: {
          textAnswer: 'Excellent session',
        },
      });
    });

    it('should accept one character', () => {
      expect(
        validatePollAnswer(textPoll, {
          textAnswer: 'A',
        }),
      ).toEqual({
        pollType: 'SHORT_TEXT',
        answer: {
          textAnswer: 'A',
        },
      });
    });

    it('should accept exactly 1000 characters', () => {
      const textAnswer = 'a'.repeat(1000);

      expect(
        validatePollAnswer(textPoll, {
          textAnswer,
        }),
      ).toEqual({
        pollType: 'SHORT_TEXT',
        answer: {
          textAnswer,
        },
      });
    });

    it.each(['', '   ', 'a'.repeat(1001)])(
      'should reject invalid text answer',
      (textAnswer) => {
        expect(() =>
          validatePollAnswer(textPoll, {
            textAnswer,
          }),
        ).toThrow(BadRequestException);
      },
    );

    it('should reject option answers', () => {
      expect(() =>
        validatePollAnswer(textPoll, {
          optionIds: [optionOne],
        }),
      ).toThrow(BadRequestException);
    });

    it('should reject rating answers', () => {
      expect(() =>
        validatePollAnswer(textPoll, {
          ratingValue: 4,
        }),
      ).toThrow(BadRequestException);
    });
  });
});
