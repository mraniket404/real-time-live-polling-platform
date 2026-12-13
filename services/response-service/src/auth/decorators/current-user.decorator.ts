import {
  createParamDecorator,
  UnauthorizedException,
} from '@nestjs/common';

import type {
  ExecutionContext,
} from '@nestjs/common';

import type {
  AuthenticatedRequest,
} from '../guards/jwt-auth.guard';

import type {
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

export const CurrentUser = createParamDecorator(
  (
    _data: unknown,
    context: ExecutionContext,
  ): AuthenticatedUser => {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw new UnauthorizedException(
        'Authentication is required',
      );
    }

    return request.user;
  },
);