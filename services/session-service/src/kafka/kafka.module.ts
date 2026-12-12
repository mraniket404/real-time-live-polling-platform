import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { KafkaProducerService } from './kafka-producer.service';
import { SubmissionStatusConsumerService } from './submission-status-consumer.service';
import { LifecycleEventService } from './lifecycle-event.service';

@Module({
  imports: [
    ConfigModule,
  ],

  providers: [
    KafkaProducerService,
    SubmissionStatusConsumerService,
    LifecycleEventService,
  ],

  exports: [
    KafkaProducerService,
    LifecycleEventService,
  ],
})
export class KafkaModule {}