import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from '../users/users.module';

import { getJwtConfig } from '../config/jwt.config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

import {
  RefreshTokenService,
} from './refresh-token.service';

import { JwtStrategy } from './strategies/jwt.strategy';

import { JwtAuthGuard } from './guards/jwt-auth.guard';

import { RolesGuard } from './guards/roles.guard';

import {
  TrustedOriginGuard,
} from './guards/trusted-origin.guard';

import {
  RefreshToken,
} from './entities/refresh-token.entity';

@Module({
  imports: [
    UsersModule,

    TypeOrmModule.forFeature([
      RefreshToken,
    ]),

    PassportModule.register({
      defaultStrategy: 'jwt',
      session: false,
    }),

    JwtModule.registerAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: getJwtConfig,
    }),
  ],

  controllers: [
    AuthController,
  ],

  providers: [
    AuthService,
    RefreshTokenService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    TrustedOriginGuard,
  ],

  exports: [
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}