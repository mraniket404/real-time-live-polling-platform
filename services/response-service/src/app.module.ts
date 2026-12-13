import { Module } from '@nestjs/common';

import { KafkaModule } from './kafka/kafka.module';

import { AnalyticsModule } from './analytics/analytics.module';

import { RealtimeModule }
  from './realtime/realtime.module';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';

import { ResponsesModule }
  from './responses/responses.module';

import { ResponseOptionsModule }
  from './response-options/response-options.module';

import { AuthModule } from './auth/auth.module';

import { getDatabaseConfig }
  from './config/database.config';

@Module({
  imports: [
    KafkaModule,

    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: getDatabaseConfig,
    }),

    HealthModule,

    ResponsesModule,

    ResponseOptionsModule,

    RealtimeModule,

    AuthModule,

    AnalyticsModule,
  ],

  controllers: [AppController],

  providers: [AppService],
})
export class AppModule {}
