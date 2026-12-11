import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import type { Request } from 'express';

import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

export const CurrentUser = createParamDecorator(
  (
    _data: unknown,
    context: ExecutionContext,
  ): AuthenticatedUser => {
    const request = context
      .switchToHttp()
      .getRequest<
        Request & {
          user?: AuthenticatedUser;
        }
      >();

    if (!request.user) {
      throw new UnauthorizedException(
        'Authentication required',
      );
    }

    return request.user;
  },
);