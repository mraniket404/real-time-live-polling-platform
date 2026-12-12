import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { Kafka, Producer } from 'kafkajs';

import { getKafkaConfig } from '../config/kafka.config';

import { KafkaTopic } from './kafka-topics.constants';

@Injectable()
export class KafkaProducerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(
    KafkaProducerService.name,
  );

  private readonly producer: Producer;

  constructor(configService: ConfigService) {
    const kafka = new Kafka(
      getKafkaConfig(configService),
    );

    this.producer = kafka.producer({
      idempotent: true,
      maxInFlightRequests: 5,
      allowAutoTopicCreation: false,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();

    this.logger.log('Kafka producer connected');
  }

  async publish(
    topic: KafkaTopic,
    key: string,
    event: object,
  ): Promise<void> {
    await this.producer.send({
      topic,
      acks: -1,
      messages: [
        {
          key,
          value: JSON.stringify(event),
        },
      ],
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect();
  }
}