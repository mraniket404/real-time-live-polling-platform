
import { z } from 'zod';

const baseSchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.literal('poll.response.submitted'),
  eventVersion: z.literal(1),
  sessionId: z.string().uuid(),
  pollId: z.string().uuid(),
  participantId: z.string().uuid(),
  submittedAt: z.string().datetime(),
});

const optionId = z.string().uuid().transform(
  (value) => value.toLowerCase(),
);

export const responseSubmittedSchema =
  z.discriminatedUnion('pollType', [
    baseSchema.extend({
      pollType: z.literal('SINGLE_CHOICE'),
      answer: z.object({
        optionIds: z.tuple([optionId]),
      }).strict(),
    }).strict(),

    baseSchema.extend({
      pollType: z.literal('MULTIPLE_CHOICE'),
      answer: z.object({
        optionIds: z.array(optionId)
          .min(1)
          .max(10)
          .refine(
            (ids) => new Set(ids).size === ids.length,
            'Duplicate options',
          ),
      }).strict(),
    }).strict(),

    baseSchema.extend({
      pollType: z.literal('RATING'),
      answer: z.object({
        ratingValue: z.number().int().min(1).max(10),
      }).strict(),
    }).strict(),

    baseSchema.extend({
      pollType: z.literal('SHORT_TEXT'),
      answer: z.object({
        textAnswer: z.string().trim().min(1).max(1000),
      }).strict(),
    }).strict(),
  ]);

export type ParsedResponseEvent =
  z.infer<typeof responseSubmittedSchema>;

export const responseRetrySchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.literal('poll.response.retry'),
  eventVersion: z.literal(1),
  originalEvent: responseSubmittedSchema,
  retryAttempt: z.number().int().min(1).max(3),
  errorCode: z.string(),
  failedAt: z.string().datetime(),
  nextRetryAt: z.string().datetime(),
}).strict();
