import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { TokenVerificationService }
  from './services/token-verification.service';

import { JwtAuthGuard }
  from './guards/jwt-auth.guard';

import { RolesGuard }
  from './guards/roles.guard';

@Module({
  imports: [
    ConfigModule,

    JwtModule.register({}),
  ],

  providers: [
    TokenVerificationService,

    JwtAuthGuard,

    RolesGuard,
  ],

  exports: [
    TokenVerificationService,

    JwtAuthGuard,

    RolesGuard,
  ],
})
export class AuthModule {}