import { z } from 'zod';

import {
  POLL_TYPE,
  isChoicePoll,
} from '../../types/poll.types';

import type {
  CreatePollRequest,
  Poll,
  PollType,
} from '../../types/poll.types';

const pollOptionSchema = z.object({
  text: z.string().trim(),

  isCorrect: z.boolean(),
});

export const pollFormSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(
        3,
        'Enter at least 3 characters.',
      )
      .max(
        500,
        'Question cannot exceed 500 characters.',
      ),

    type: z.enum([
      POLL_TYPE.SINGLE_CHOICE,
      POLL_TYPE.MULTIPLE_CHOICE,
      POLL_TYPE.RATING,
      POLL_TYPE.SHORT_TEXT,
    ]),

    isQuiz: z.boolean(),

    points: z.number(),

    ratingMin: z.number(),

    ratingMax: z.number(),

    options: z.array(
      pollOptionSchema,
    ),
  })

  .superRefine((data, ctx) => {
    const isChoice = isChoicePoll(
      data.type,
    );

    // Quiz is only available for choice polls.

    if (data.isQuiz && !isChoice) {
      ctx.addIssue({
        code: 'custom',
        path: ['isQuiz'],
        message:
          'Quiz mode is only available for choice polls.',
      });
    }

    // Validate quiz points.

    if (data.isQuiz) {
      if (
        !Number.isInteger(data.points) ||
        data.points < 1 ||
        data.points > 100
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['points'],
          message:
            'Quiz points must be between 1 and 100.',
        });
      }
    }

    // Choice poll validation.

    if (isChoice) {
      if (
        data.options.length < 2 ||
        data.options.length > 10
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message:
            'Add between 2 and 10 options.',
        });
      }

      const uniqueOptions =
        new Set<string>();

      data.options.forEach(
        (option, index) => {
          const text =
            option.text.trim();

          if (
            text.length < 1 ||
            text.length > 200
          ) {
            ctx.addIssue({
              code: 'custom',
              path: [
                'options',
                index,
                'text',
              ],
              message:
                'Option must contain 1–200 characters.',
            });
          }

          const normalizedText =
            text.toLowerCase();

          if (
            normalizedText &&
            uniqueOptions.has(
              normalizedText,
            )
          ) {
            ctx.addIssue({
              code: 'custom',
              path: [
                'options',
                index,
                'text',
              ],
              message:
                'Duplicate options are not allowed.',
            });
          }

          uniqueOptions.add(
            normalizedText,
          );
        },
      );

      // Correct answer validation.

      if (data.isQuiz) {
        const correctCount =
          data.options.filter(
            (option) =>
              option.isCorrect,
          ).length;

        if (
          data.type ===
            POLL_TYPE.SINGLE_CHOICE &&
          correctCount !== 1
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['options'],
            message:
              'Select exactly one correct answer.',
          });
        }

        if (
          data.type ===
            POLL_TYPE.MULTIPLE_CHOICE &&
          correctCount < 1
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['options'],
            message:
              'Select at least one correct answer.',
          });
        }
      }
    }

    // Rating poll validation.

    if (
      data.type === POLL_TYPE.RATING
    ) {
      if (
        !Number.isInteger(
          data.ratingMin,
        ) ||
        data.ratingMin < 1 ||
        data.ratingMin > 10
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['ratingMin'],
          message:
            'Minimum rating must be between 1 and 10.',
        });
      }

      if (
        !Number.isInteger(
          data.ratingMax,
        ) ||
        data.ratingMax < 1 ||
        data.ratingMax > 10
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['ratingMax'],
          message:
            'Maximum rating must be between 1 and 10.',
        });
      }

      if (
        data.ratingMin >=
        data.ratingMax
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['ratingMax'],
          message:
            'Maximum rating must be greater than minimum rating.',
        });
      }
    }
  });

export type PollFormValues =
  z.infer<typeof pollFormSchema>;

// Initial form state.

export function getPollDefaultValues(
  type: PollType =
    POLL_TYPE.SINGLE_CHOICE,
): PollFormValues {
  return {
    question: '',
    type,
    isQuiz: false,
    points: 10,
    ratingMin: 1,
    ratingMax: 5,

    options: [
      {
        text: '',
        isCorrect: false,
      },
      {
        text: '',
        isCorrect: false,
      },
    ],
  };
}

// Convert existing poll into editable form state.

export function getEditPollValues(
  poll: Poll,
): PollFormValues {
  return {
    question: poll.question,
    type: poll.type,
    isQuiz: poll.isQuiz,
    points: poll.points || 10,
    ratingMin: poll.ratingMin ?? 1,
    ratingMax: poll.ratingMax ?? 5,

    options: isChoicePoll(poll.type)
      ? poll.options.map((option) => ({
          text: option.text,
          isCorrect: option.isCorrect,
        }))
      : [
          {
            text: '',
            isCorrect: false,
          },
          {
            text: '',
            isCorrect: false,
          },
        ],
  };
}

// Convert UI form values into backend request.

export function toPollRequest(
  values: PollFormValues,
): CreatePollRequest {
  const isChoice = isChoicePoll(
    values.type,
  );

  const isQuiz =
    isChoice && values.isQuiz;

  const payload: CreatePollRequest = {
    question: values.question.trim(),

    type: values.type,

    isQuiz,

    points: isQuiz
      ? values.points
      : 0,
  };

  if (isChoice) {
    payload.options =
      values.options.map((option) => ({
        text: option.text.trim(),

        isCorrect:
          isQuiz && option.isCorrect,
      }));
  }

  if (
    values.type === POLL_TYPE.RATING
  ) {
    payload.ratingMin =
      values.ratingMin;

    payload.ratingMax =
      values.ratingMax;
  }

  return payload;
}