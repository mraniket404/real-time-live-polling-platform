
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';

import { SubmitResponseDto } from './dto/submit-response.dto';
import { SubmissionResponseDto } from './dto/submission-response.dto';
import { SubmissionValidationService } from './submission-validation.service';

import type {
  ResponseSubmittedEvent,
} from '../kafka/events/response-submitted.event';

import { KAFKA_TOPICS } from '../kafka/kafka-topics.constants';

import {
  getResponsePartitionKey,
} from '../kafka/kafka-partition-key.util';

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly validationService: SubmissionValidationService,
  ) {}

  async submit(
    pollId: string,
    participantId: string,
    dto: SubmitResponseDto,
  ): Promise<SubmissionResponseDto> {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const context =
          await this.validationService.validateSubmission(
            manager,
            pollId,
            participantId,
            dto,
          );

        const submissionId = randomUUID();
        const eventId = randomUUID();
        const submittedAt = new Date().toISOString();

        const event: ResponseSubmittedEvent = {
          eventId,
          eventType: 'poll.response.submitted',
          eventVersion: 1,
          sessionId: context.session.id,
          pollId: context.poll.id,
          participantId,
          submittedAt,
          ...context.validatedAnswer,
        };

        const inserted = await manager.query<
          { id: string }[]
        >(
          `
          INSERT INTO session.submission_requests (
            id,
            event_id,
            poll_id,
            participant_id,
            status
          )
          VALUES ($1, $2, $3, $4, 'QUEUED')
          ON CONFLICT (
            poll_id,
            participant_id
          )
          DO NOTHING
          RETURNING id
          `,
          [
            submissionId,
            eventId,
            pollId,
            participantId,
          ],
        );

        if (inserted.length === 0) {
          throw new ConflictException(
            'You have already submitted a response to this poll',
          );
        }

        await manager.query(
          `
          INSERT INTO session.outbox_events (
            id,
            topic,
            partition_key,
            payload
          )
          VALUES ($1, $2, $3, $4::jsonb)
          `,
          [
            eventId,
            KAFKA_TOPICS.RESPONSE_SUBMITTED,
            getResponsePartitionKey(
              pollId,
              participantId,
            ),
            JSON.stringify(event),
          ],
        );

        return {
          submissionId,
          eventId,
          pollId,
          status: 'QUEUED',
          message: 'Response accepted for processing',
          submittedAt,
        };
      },
    );
  }

  async getStatus(
    submissionId: string,
    participantId: string,
  ) {
    const rows = await this.dataSource.query<
      {
        id: string;
        eventId: string;
        pollId: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
      }[]
    >(
      `
      SELECT
        id,
        event_id AS "eventId",
        poll_id AS "pollId",
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM session.submission_requests
      WHERE id = $1
        AND participant_id = $2
      `,
      [submissionId, participantId],
    );

    if (!rows[0]) {
      throw new NotFoundException(
        'Submission not found',
      );
    }

    return rows[0];
  }
}
