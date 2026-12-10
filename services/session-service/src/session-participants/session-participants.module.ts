import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SessionParticipant } from './entities/session-participant.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([SessionParticipant]),
  ],

  exports: [TypeOrmModule],
})
export class SessionParticipantsModule {}