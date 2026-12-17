import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import type { Request } from 'express';

import {
  getCorsOrigins,
} from '../../config/security.config';

@Injectable()
export class TrustedOriginGuard
  implements CanActivate
{
  private readonly allowedOrigins: Set<string>;

  constructor(
    configService: ConfigService,
  ) {
    this.allowedOrigins = new Set(
      getCorsOrigins(configService),
    );
  }

  canActivate(
    context: ExecutionContext,
  ): boolean {
    const request = context
      .switchToHttp()
      .getRequest<Request>();

    const origin = request.headers.origin;

    if (
      typeof origin !== 'string' ||
      !this.allowedOrigins.has(origin)
    ) {
      throw new ForbiddenException(
        'Untrusted request origin',
      );
    }

    return true;
  }
}