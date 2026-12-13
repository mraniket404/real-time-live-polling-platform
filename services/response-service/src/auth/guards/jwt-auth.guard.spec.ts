import { UnauthorizedException } from '@nestjs/common';

import type {
  ExecutionContext,
} from '@nestjs/common';

import {
  JwtAuthGuard,
  AuthenticatedRequest,
} from './jwt-auth.guard';

import { TokenVerificationService }
  from '../services/token-verification.service';

import { UserRole }
  from '../enums/user-role.enum';

import { randomUUID } from 'node:crypto';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  const authenticatedUser = {
    userId: randomUUID(),
    role: UserRole.PARTICIPANT,
    expiresAt: Date.now() + 900000,
  };

  const verify = jest.fn();

  beforeEach(() => {
    verify.mockReset();

    guard = new JwtAuthGuard({
      verify,
    } as unknown as TokenVerificationService);
  });

  function createContext(
    authorization?: string,
  ) {
    const request = {
      headers: {
        authorization,
      },
    } as AuthenticatedRequest;

    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return {
      request,
      context,
    };
  }

  it('GUARD01: accepts a valid Bearer token', async () => {
    verify.mockResolvedValue(
      authenticatedUser,
    );

    const { context, request } =
      createContext('Bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(verify).toHaveBeenCalledWith(
      'valid-token',
    );

    expect(request.user).toEqual(
      authenticatedUser,
    );
  });

  it('GUARD02: rejects missing authorization', async () => {
    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(verify).not.toHaveBeenCalled();
  });

  it('GUARD03: rejects Basic authentication', async () => {
    const { context } =
      createContext('Basic invalid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('GUARD04: rejects an empty Bearer token', async () => {
    const { context } =
      createContext('Bearer ');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('GUARD05: rejects multiple token values', async () => {
    const { context } =
      createContext('Bearer token1 token2');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('GUARD06: propagates token verification failure', async () => {
    verify.mockRejectedValue(
      new UnauthorizedException(
        'Invalid access token',
      ),
    );

    const { context } =
      createContext('Bearer invalid-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('GUARD07: accepts a case-insensitive Bearer scheme', async () => {
    verify.mockResolvedValue(
      authenticatedUser,
    );

    const { context } =
      createContext('bearer valid-token');

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);
  });
});