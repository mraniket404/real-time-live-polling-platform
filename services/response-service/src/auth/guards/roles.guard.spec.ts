import {
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import type {
  ExecutionContext,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';

import { UserRole } from '../enums/user-role.enum';

import { randomUUID } from 'node:crypto';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const getAllAndOverride = jest.fn();

  beforeEach(() => {
    getAllAndOverride.mockReset();

    guard = new RolesGuard({
      getAllAndOverride,
    } as unknown as Reflector);
  });

  function createContext(
    role?: UserRole,
  ): ExecutionContext {
    return {
      getHandler: () => jest.fn(),

      getClass: () => class TestController {},

      switchToHttp: () => ({
        getRequest: () => ({
          user: role
            ? {
                userId: randomUUID(),
                role,
                expiresAt: Date.now() + 900000,
              }
            : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('ROLE01: allows a HOST on a HOST endpoint', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.HOST,
    ]);

    expect(
      guard.canActivate(
        createContext(UserRole.HOST),
      ),
    ).toBe(true);
  });

  it('ROLE02: denies a PARTICIPANT on a HOST endpoint', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.HOST,
    ]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toThrow(ForbiddenException);
  });

  it('ROLE03: allows a PARTICIPANT on a shared endpoint', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.HOST,
      UserRole.PARTICIPANT,
    ]);

    expect(
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toBe(true);
  });

  it('ROLE04: denies ADMIN when not explicitly allowed', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.HOST,
      UserRole.PARTICIPANT,
    ]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.ADMIN),
      ),
    ).toThrow(ForbiddenException);
  });

  it('ROLE05: rejects an unauthenticated request', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.HOST,
    ]);

    expect(() =>
      guard.canActivate(createContext()),
    ).toThrow(UnauthorizedException);
  });

  it('ROLE06: allows an authenticated user without role metadata', () => {
    getAllAndOverride.mockReturnValue(
      undefined,
    );

    expect(
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toBe(true);
  });

  it('ROLE07: allows ADMIN when explicitly required', () => {
    getAllAndOverride.mockReturnValue([
      UserRole.ADMIN,
    ]);

    expect(
      guard.canActivate(
        createContext(UserRole.ADMIN),
      ),
    ).toBe(true);
  });

  it('ROLE08: rejects unauthenticated requests without role metadata', () => {
    getAllAndOverride.mockReturnValue(
      undefined,
    );

    expect(() =>
      guard.canActivate(createContext()),
    ).toThrow(UnauthorizedException);
  });
});