
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';

import type {
  ParsedResponseEvent,
} from '../kafka/utils/event-validation.util';

import {
  calculateQuizScore,
} from './utils/quiz-scoring.util';

interface PollConfiguration {
  id: string;
  session_id: string;
  type: string;
  is_quiz: boolean;
  points: number;
  rating_min: number | null;
  rating_max: number | null;
  opened_at: Date | null;
  closed_at: Date | null;
}

interface PollOption {
  id: string;
  is_correct: boolean;
}

interface ExistingResponse {
  id: string;
  event_id: string;
  poll_id: string;
  participant_id: string;
}

export class PermanentProcessingError extends Error {}

@Injectable()
export class ResponseProcessingService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  async process(event: ParsedResponseEvent) {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const polls = await manager.query<
          PollConfiguration[]
        >(
          `
          SELECT id, session_id, type,
                 is_quiz, points,
                 rating_min, rating_max,
                 opened_at, closed_at
          FROM session.polls
          WHERE id = $1
          `,
          [event.pollId],
        );

        const poll = polls[0];

        if (
          !poll ||
          poll.session_id !== event.sessionId ||
          poll.type !== event.pollType
        ) {
          throw new PermanentProcessingError(
            'INVALID_POLL_CONFIGURATION',
          );
        }

        const submittedAt = new Date(event.submittedAt);

        if (
          !poll.opened_at ||
          submittedAt < poll.opened_at ||
          (
            poll.closed_at &&
            submittedAt > poll.closed_at
          )
        ) {
          throw new PermanentProcessingError(
            'INVALID_SUBMISSION_TIME',
          );
        }

        let selectedOptionIds: readonly string[] = [];
        let textAnswer: string | null = null;
        let ratingValue: number | null = null;
        let score = 0;

        switch (event.pollType) {
          case 'SINGLE_CHOICE':
          case 'MULTIPLE_CHOICE': {
            selectedOptionIds = event.answer.optionIds;

            const options = await manager.query<
              PollOption[]
            >(
              `
              SELECT id, is_correct
              FROM session.options
              WHERE poll_id = $1
              `,
              [event.pollId],
            );

            const allowed = new Set(
              options.map((option) => option.id),
            );

            if (
              !selectedOptionIds.every(
                (id) => allowed.has(id),
              )
            ) {
              throw new PermanentProcessingError(
                'INVALID_OPTION',
              );
            }

            score = calculateQuizScore({
              isQuiz: poll.is_quiz,
              points: poll.points,
              selectedOptionIds,
              correctOptionIds: options
                .filter((option) => option.is_correct)
                .map((option) => option.id),
            });

            break;
          }

          case 'RATING':
            ratingValue = event.answer.ratingValue;

            if (
              poll.rating_min === null ||
              poll.rating_max === null ||
              ratingValue < poll.rating_min ||
              ratingValue > poll.rating_max
            ) {
              throw new PermanentProcessingError(
                'INVALID_RATING',
              );
            }

            break;

          case 'SHORT_TEXT':
            textAnswer = event.answer.textAnswer;
            break;
        }

        const responseId = randomUUID();

        const inserted = await manager.query<
          { id: string }[]
        >(
          `
          INSERT INTO response.responses (
            id,
            event_id,
            poll_id,
            participant_id,
            text_answer,
            rating_value,
            score,
            submitted_at
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT DO NOTHING
          RETURNING id
          `,
          [
            responseId,
            event.eventId,
            event.pollId,
            event.participantId,
            textAnswer,
            ratingValue,
            score,
            submittedAt,
          ],
        );

        if (inserted.length === 0) {
          const existing = await manager.query<
            ExistingResponse[]
          >(
            `
            SELECT id, event_id,
                   poll_id, participant_id
            FROM response.responses
            WHERE event_id = $1
               OR (
                 poll_id = $2
                 AND participant_id = $3
               )
            `,
            [
              event.eventId,
              event.pollId,
              event.participantId,
            ],
          );

          const previous = existing.find(
            (row) =>
              row.event_id === event.eventId &&
              row.poll_id === event.pollId &&
              row.participant_id === event.participantId,
          );

          if (!previous) {
            throw new PermanentProcessingError(
              'DUPLICATE_RESPONSE_CONFLICT',
            );
          }

          return {
            responseId: previous.id,
            duplicate: true,
          };
        }

        if (selectedOptionIds.length > 0) {
          await manager.query(
            `
            INSERT INTO response.response_options (
              response_id,
              option_id
            )
            SELECT $1::uuid, option_id
            FROM unnest($2::uuid[]) AS option_id
            `,
            [responseId, selectedOptionIds],
          );
        }

        return {
          responseId,
          duplicate: false,
        };
      },
    );
  }
}
