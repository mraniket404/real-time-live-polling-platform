import { KafkaModule } from '../kafka/kafka.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from './entities/session.entity';
import { Poll } from '../polls/entities/poll.entity';
import { Option } from '../options/entities/option.entity';
import { SessionParticipant } from '../session-participants/entities/session-participant.entity';

import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { SessionJoiningService } from './session-joining.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Session,
      Poll,
      Option,
      SessionParticipant,
    ]),
    AuthModule,
    KafkaModule,
  ],
  controllers: [
    SessionsController,
  ],
  providers: [
    SessionsService,
    SessionJoiningService,
  ],
  exports: [
    SessionsService,
    SessionJoiningService,
  ],
})
export class SessionsModule {}
