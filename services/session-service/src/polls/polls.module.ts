import { KafkaModule } from '../kafka/kafka.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { Session } from '../sessions/entities/session.entity';
import { Option } from '../options/entities/option.entity';

import { Poll } from './entities/poll.entity';
import { PollsController } from './polls.controller';
import { PollsService } from './polls.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Session,
      Poll,
      Option,
    ]),
    AuthModule,
    KafkaModule,
  ],
  controllers: [PollsController],
  providers: [PollsService],
  exports: [PollsService],
})
export class PollsModule {}
