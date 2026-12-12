import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Consumer } from 'kafkajs';
import { z } from 'zod';
import { getKafkaConfig } from '../config/kafka.config';
import { KAFKA_TOPICS } from './kafka-topics.constants';

const base = z.object({
  eventId: z.string().uuid(),
  eventVersion: z.literal(1),
  sessionId: z.string().uuid(),
  occurredAt: z.string().datetime(),
});
const schema = z.discriminatedUnion('eventType', [
  base.extend({ eventType: z.literal('session.started') }).strict(),
  base.extend({ eventType: z.literal('session.ended') }).strict(),
  base.extend({ eventType: z.literal('poll.opened'), pollId: z.string().uuid() }).strict(),
  base.extend({ eventType: z.literal('poll.closed'), pollId: z.string().uuid() }).strict(),
]);

@Injectable()
export class LifecycleConsumerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(LifecycleConsumerService.name);
  private readonly consumer: Consumer;

  constructor(config: ConfigService) {
    this.consumer = new Kafka(getKafkaConfig(config)).consumer({
      groupId: config.getOrThrow<string>('KAFKA_LIFECYCLE_GROUP_ID'),
      allowAutoTopicCreation: false,
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({ topics: [KAFKA_TOPICS.SESSION_LIFECYCLE], fromBeginning: true });
    await this.consumer.run({
      autoCommit: false,
      eachMessage: async ({ topic, partition, message }) => {
        let raw: unknown;
        try { raw = JSON.parse(message.value?.toString() ?? ''); }
        catch { raw = null; }
        const result = schema.safeParse(raw);
        if (result.success) {
          this.logger.log(`Lifecycle event received: ${result.data.eventType}`);
        } else {
          this.logger.warn('Invalid lifecycle event skipped');
        }
        await this.consumer.commitOffsets([{ topic, partition, offset: (BigInt(message.offset) + 1n).toString() }]);
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect();
  }
}
