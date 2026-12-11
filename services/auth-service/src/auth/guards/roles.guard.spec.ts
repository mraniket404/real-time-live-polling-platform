
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../../users/enums/user-role.enum';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const userId =
    '00000000-0000-4000-8000-000000000001';

  function createContext(
    role?: UserRole,
  ): ExecutionContext {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),

      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({
          user: role
            ? {
                userId,
                role,
              }
            : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  function setAllowedRoles(
    roles: UserRole[] | undefined,
  ): void {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(roles);
  }

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // RBAC-UNIT-01

  it('should allow access when no roles are required', () => {
    setAllowedRoles(undefined);

    expect(
      guard.canActivate(createContext()),
    ).toBe(true);
  });

  // RBAC-UNIT-02

  it('should reject unauthenticated user on restricted route', () => {
    setAllowedRoles([UserRole.ADMIN]);

    expect(() =>
      guard.canActivate(createContext()),
    ).toThrow(UnauthorizedException);
  });

  // RBAC-UNIT-03

  it('should allow ADMIN on admin route', () => {
    setAllowedRoles([UserRole.ADMIN]);

    expect(
      guard.canActivate(
        createContext(UserRole.ADMIN),
      ),
    ).toBe(true);
  });

  // RBAC-UNIT-04

  it('should allow HOST on host route', () => {
    setAllowedRoles([UserRole.HOST]);

    expect(
      guard.canActivate(
        createContext(UserRole.HOST),
      ),
    ).toBe(true);
  });

  // RBAC-UNIT-05

  it('should allow PARTICIPANT on participant route', () => {
    setAllowedRoles([UserRole.PARTICIPANT]);

    expect(
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toBe(true);
  });

  // RBAC-UNIT-06

  it('should reject HOST on admin route', () => {
    setAllowedRoles([UserRole.ADMIN]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.HOST),
      ),
    ).toThrow(ForbiddenException);
  });

  // RBAC-UNIT-07

  it('should reject PARTICIPANT on admin route', () => {
    setAllowedRoles([UserRole.ADMIN]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toThrow(ForbiddenException);
  });

  // RBAC-UNIT-08

  it('should reject PARTICIPANT on host route', () => {
    setAllowedRoles([UserRole.HOST]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.PARTICIPANT),
      ),
    ).toThrow(ForbiddenException);
  });

  // RBAC-UNIT-09

  it('should not automatically allow ADMIN on host-only route', () => {
    setAllowedRoles([UserRole.HOST]);

    expect(() =>
      guard.canActivate(
        createContext(UserRole.ADMIN),
      ),
    ).toThrow(ForbiddenException);
  });

  // RBAC-UNIT-10

  it('should allow ADMIN when multiple roles are permitted', () => {
    setAllowedRoles([
      UserRole.ADMIN,
      UserRole.HOST,
    ]);

    expect(
      guard.canActivate(
        createContext(UserRole.ADMIN),
      ),
    ).toBe(true);
  });

  // RBAC-UNIT-11

  it('should allow HOST when multiple roles are permitted', () => {
    setAllowedRoles([
      UserRole.ADMIN,
      UserRole.HOST,
    ]);

    expect(
      guard.canActivate(
        createContext(UserRole.HOST),
      ),
    ).toBe(true);
  });

  // RBAC-UNIT-12

  it('should read role metadata from handler and controller', () => {
    const context = createContext(UserRole.ADMIN);

    const handler = () => undefined;
    class TestController {}

    jest
      .spyOn(context, 'getHandler')
      .mockReturnValue(handler);

    jest
      .spyOn(context, 'getClass')
      .mockReturnValue(TestController);

    const reflectorSpy = jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue([UserRole.ADMIN]);

    expect(
      guard.canActivate(context),
    ).toBe(true);

    expect(reflectorSpy).toHaveBeenCalledWith(
      ROLES_KEY,
      [handler, TestController],
    );
  });
});
