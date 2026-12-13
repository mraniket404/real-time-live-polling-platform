import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import type {
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';

import type { Request } from 'express';

import { TokenVerificationService }
  from '../services/token-verification.service';

import type { AuthenticatedUser }
  from '../interfaces/authenticated-user.interface';

export interface AuthenticatedRequest
  extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokenVerificationService:
      TokenVerificationService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authorization =
      request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException(
        'Access token is required',
      );
    }

    const match =
      /^Bearer ([^\s]+)$/i.exec(authorization);

    if (!match) {
      throw new UnauthorizedException(
        'Invalid authorization header',
      );
    }

    const token = match[1];

    request.user =
      await this.tokenVerificationService.verify(
        token,
      );

    return true;
  }
}