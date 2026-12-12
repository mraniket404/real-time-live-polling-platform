import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import {
  ResponseProcessingModule,
} from '../responses/response-processing.module';

import {
  RealtimeModule,
} from '../realtime/realtime.module';

import {
  KafkaProducerService,
} from './kafka-producer.service';

import {
  ResponseConsumerService,
} from './response-consumer.service';

import {
  LifecycleConsumerService,
} from './lifecycle-consumer.service';

@Module({
  imports: [
    ConfigModule,
    ResponseProcessingModule,
    RealtimeModule,
  ],

  providers: [
    KafkaProducerService,
    ResponseConsumerService,
    LifecycleConsumerService,
  ],

  exports: [
    KafkaProducerService,
  ],
})
export class KafkaModule {}