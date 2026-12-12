
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { KafkaModule } from '../kafka/kafka.module';

import { Session } from '../sessions/entities/session.entity';
import { Poll } from '../polls/entities/poll.entity';
import { Option } from '../options/entities/option.entity';
import { SessionParticipant } from '../session-participants/entities/session-participant.entity';

import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';
import { SubmissionValidationService } from './submission-validation.service';
import { OutboxPublisherService } from './outbox-publisher.service';

@Module({
  imports: [
    AuthModule,
    KafkaModule,

    TypeOrmModule.forFeature([
      Session,
      Poll,
      Option,
      SessionParticipant,
    ]),
  ],

  controllers: [
    SubmissionsController,
  ],

  providers: [
    SubmissionsService,
    SubmissionValidationService,
    OutboxPublisherService,
  ],

  exports: [
    SubmissionsService,
  ],
})
export class SubmissionsModule {}
