import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';
import { SessionsModule } from './sessions/sessions.module';
import { PollsModule } from './polls/polls.module';
import { OptionsModule } from './options/options.module';
import { SessionParticipantsModule } from './session-participants/session-participants.module';

import { getDatabaseConfig } from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),

    HealthModule,

    SessionsModule,

    PollsModule,

    OptionsModule,

    SessionParticipantsModule,
  ],

  controllers: [AppController],

  providers: [AppService],
})
export class AppModule {}