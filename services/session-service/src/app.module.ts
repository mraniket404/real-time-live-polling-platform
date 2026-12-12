
import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { SessionsModule } from './sessions/sessions.module';
import { PollsModule } from './polls/polls.module';
import { SubmissionsModule } from './submissions/submissions.module';

import { getDatabaseConfig } from './config/database.config';
import { getPositiveInteger } from './config/security.config';

@Module({
  imports: [
    // ENVIRONMENT CONFIGURATION

    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // POSTGRESQL DATABASE

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: getDatabaseConfig,
    }),

    // RATE LIMITING

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (
        configService: ConfigService,
      ) => [
        {
          name: 'default',

          ttl: getPositiveInteger(
            configService,
            'RATE_LIMIT_TTL',
          ),

          limit: getPositiveInteger(
            configService,
            'RATE_LIMIT_MAX',
          ),
        },

        {
          name: 'join',

          ttl: getPositiveInteger(
            configService,
            'RATE_LIMIT_TTL',
          ),

          limit: getPositiveInteger(
            configService,
            'SESSION_JOIN_RATE_LIMIT',
          ),
        },

        {
          name: 'submit',

          ttl: getPositiveInteger(
            configService,
            'RATE_LIMIT_TTL',
          ),

          limit: getPositiveInteger(
            configService,
            'SUBMISSION_RATE_LIMIT',
          ),
        },
      ],
    }),

    // FEATURE MODULES

    HealthModule,
    AuthModule,
    SessionsModule,
    PollsModule,
    SubmissionsModule,
  ],

  controllers: [
    AppController,
  ],

  providers: [
    AppService,
  ],
})
export class AppModule {}
