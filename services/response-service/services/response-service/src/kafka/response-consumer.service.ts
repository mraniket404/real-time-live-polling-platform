import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import {
  Kafka,
  Consumer,
  EachMessagePayload,
} from 'kafkajs';

import { randomUUID } from 'node:crypto';

import {
  getKafkaConfig,
} from '../config/kafka.config';

import {
  KAFKA_TOPICS,
} from './kafka-topics.constants';

import {
  KafkaProducerService,
} from './kafka-producer.service';

import {
  responseSubmittedSchema,
  responseRetrySchema,
} from './utils/event-validation.util';

import type {
  ParsedResponseEvent,
} from './utils/event-validation.util';

import {
  ResponseProcessingService,
  PermanentProcessingError,
} from '../responses/response-processing.service';

import {
  getResponsePartitionKey,
} from './kafka-partition-key.util';

import {
  RealtimeBroadcastService,
} from '../realtime/services/realtime-broadcast.service';

@Injectable()
export class ResponseConsumerService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(
    ResponseConsumerService.name,
  );

  private readonly consumer: Consumer;

  constructor(
    configService: ConfigService,

    private readonly producer: KafkaProducerService,

    private readonly processing: ResponseProcessingService,

    private readonly broadcast: RealtimeBroadcastService,
  ) {
    const kafka = new Kafka(
      getKafkaConfig(configService),
    );

    this.consumer = kafka.consumer({
      groupId: configService.getOrThrow<string>(
        'KAFKA_CONSUMER_GROUP_ID',
      ),

      allowAutoTopicCreation: false,

      sessionTimeout: 30000,

      heartbeatInterval: 3000,
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.consumer.connect();

    await this.consumer.subscribe({
      topics: [
        KAFKA_TOPICS.RESPONSE_SUBMITTED,
        KAFKA_TOPICS.RESPONSE_RETRY,
      ],

      fromBeginning: true,
    });

    await this.consumer.run({
      autoCommit: false,

      eachMessage: (payload) =>
        this.handle(payload),
    });

    this.logger.log(
      'Response consumer started',
    );
  }

  private async handle(
    payload: EachMessagePayload,
  ): Promise<void> {
    const {
      topic,
      message,
      heartbeat,
    } = payload;

    let event: ParsedResponseEvent;

    let retryAttempt = 0;

    // Step 1: Parse and validate Kafka event
    try {
      const raw: unknown = JSON.parse(
        message.value?.toString() ?? '',
      );

      if (
        topic === KAFKA_TOPICS.RESPONSE_RETRY
      ) {
        const retry =
          responseRetrySchema.parse(raw);

        event = retry.originalEvent;

        retryAttempt = retry.retryAttempt;

        const dueAt = Date.parse(
          retry.nextRetryAt,
        );

        if (
          dueAt - Date.now() > 10000
        ) {
          throw new Error(
            'Invalid retry schedule',
          );
        }

        while (Date.now() < dueAt) {
          await new Promise<void>((resolve) =>
            setTimeout(resolve, 250),
          );

          await heartbeat();
        }
      } else {
        event =
          responseSubmittedSchema.parse(raw);
      }
    } catch {
      await this.publishDlq(
        payload,
        null,
        retryAttempt,
        'INVALID_EVENT',
      );

      await this.commit(payload);

      return;
    }

    // Step 2: Generate partition key
    const key = getResponsePartitionKey(
      event.pollId,
      event.participantId,
    );

    let result: {
      responseId: string;
      duplicate: boolean;
    };

    // Step 3: Process and persist response
    try {
      result = await this.processing.process(
        event,
      );
    } catch (error) {
      // Permanent processing failure
      if (
        error instanceof PermanentProcessingError
      ) {
        await this.publishDlq(
          payload,
          event.eventId,
          retryAttempt,
          error.message,
        );

        await this.publishStatus(
          event,
          'FAILED',
          {
            errorCode: error.message,
          },
        );

        // Notify only the affected participant
        this.notify(() =>
          this.broadcast.broadcastSubmissionFailed(
            event.participantId,
            {
              eventId: event.eventId,

              sessionId: event.sessionId,

              pollId: event.pollId,

              errorCode: error.message,

              processedAt:
                new Date().toISOString(),
            },
          ),
        );

        await this.commit(payload);

        return;
      }

      // Preserve accepted responses after retry exhaustion
      if (retryAttempt >= 3) {
        this.logger.error(
          'Processing retries exhausted; offset not committed',
        );

        throw error;
      }

      // Exponential retry backoff
      const delay =
        1000 * (2 ** retryAttempt);

      await this.producer.publish(
        KAFKA_TOPICS.RESPONSE_RETRY,

        key,

        {
          eventId: randomUUID(),

          eventType: 'poll.response.retry',

          eventVersion: 1,

          originalEvent: event,

          retryAttempt: retryAttempt + 1,

          errorCode: 'PROCESSING_ERROR',

          failedAt:
            new Date().toISOString(),

          nextRetryAt: new Date(
            Date.now() + delay,
          ).toISOString(),
        },
      );

      await this.commit(payload);

      return;
    }

    // Step 4: Publish successful processing status
    await this.publishStatus(
      event,

      'PROCESSED',

      {
        responseId: result.responseId,
      },
    );

    const updatedAt =
      new Date().toISOString();

    // Step 5: Notify the participant privately
    this.notify(() =>
      this.broadcast.broadcastSubmissionProcessed(
        event.participantId,

        {
          eventId: event.eventId,

          sessionId: event.sessionId,

          pollId: event.pollId,

          responseId: result.responseId,

          processedAt: updatedAt,
        },
      ),
    );

    // Step 6: Notify session members about updated results
    this.notify(() =>
      this.broadcast.broadcastResultsUpdated({
        eventId: event.eventId,

        sessionId: event.sessionId,

        pollId: event.pollId,

        updatedAt,
      }),
    );

    // Step 7: Notify session members about leaderboard changes
    this.notify(() =>
      this.broadcast.broadcastLeaderboardUpdated({
        eventId: event.eventId,

        sessionId: event.sessionId,

        updatedAt,
      }),
    );

    // Step 8: Commit Kafka offset
    await this.commit(payload);

    this.logger.log(
      `Response processed: duplicate=${result.duplicate}`,
    );
  }

  // Best-effort realtime notification
  private notify(
    send: () => void,
  ): void {
    try {
      send();
    } catch {
      this.logger.warn(
        'Realtime broadcast failed; clients must recover state',
      );
    }
  }

  // Publish response processing status
  private async publishStatus(
    event: ParsedResponseEvent,

    status: 'PROCESSED' | 'FAILED',

    details: {
      responseId?: string;
      errorCode?: string;
    },
  ): Promise<void> {
    await this.producer.publish(
      KAFKA_TOPICS.RESPONSE_STATUS,

      getResponsePartitionKey(
        event.pollId,
        event.participantId,
      ),

      {
        eventId: randomUUID(),

        eventType: 'poll.response.status',

        eventVersion: 1,

        originalEventId: event.eventId,

        sessionId: event.sessionId,

        pollId: event.pollId,

        participantId: event.participantId,

        processedAt:
          new Date().toISOString(),

        status,

        ...details,
      },
    );
  }

  // Publish invalid or permanently failed event to DLQ
  private async publishDlq(
    payload: EachMessagePayload,

    originalEventId: string | null,

    retryAttempts: number,

    errorCode: string,
  ): Promise<void> {
    await this.producer.publish(
      KAFKA_TOPICS.RESPONSE_DLQ,

      originalEventId ?? randomUUID(),

      {
        eventId: randomUUID(),

        eventType: 'poll.response.dlq',

        eventVersion: 1,

        originalEventId,

        sourceTopic: payload.topic,

        sourcePartition: payload.partition,

        sourceOffset: payload.message.offset,

        originalPayload: null,

        retryAttempts,

        errorCode,

        failedAt:
          new Date().toISOString(),
      },
    );
  }

  // Manually commit the next Kafka offset
  private async commit(
    payload: EachMessagePayload,
  ): Promise<void> {
    await this.consumer.commitOffsets([
      {
        topic: payload.topic,

        partition: payload.partition,

        offset: (
          BigInt(payload.message.offset) + 1n
        ).toString(),
      },
    ]);
  }

  // Graceful consumer shutdown
  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect();
  }
}