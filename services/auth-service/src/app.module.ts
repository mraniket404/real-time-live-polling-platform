import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  ThrottlerModule,
  ThrottlerGuard,
} from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';

import { getDatabaseConfig } from './config/database.config';
import { getPositiveInteger } from './config/security.config';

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

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => {
        const ttl = getPositiveInteger(
          configService,
          'RATE_LIMIT_TTL',
          60000,
        );

        return [
          {
            name: 'default',
            ttl,
            limit: getPositiveInteger(
              configService,
              'RATE_LIMIT_MAX',
              100,
            ),
          },
          {
            name: 'login',
            ttl,
            limit: getPositiveInteger(
              configService,
              'AUTH_LOGIN_RATE_LIMIT',
              5,
            ),
          },
          {
            name: 'register',
            ttl,
            limit: getPositiveInteger(
              configService,
              'AUTH_REGISTER_RATE_LIMIT',
              5,
            ),
          },
        ];
      },
    }),

    HealthModule,
    UsersModule,
    AuthModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}