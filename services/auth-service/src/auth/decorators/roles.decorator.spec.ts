
import 'reflect-metadata';

import { Reflector } from '@nestjs/core';

import { Roles, ROLES_KEY } from './roles.decorator';

import { UserRole } from '../../users/enums/user-role.enum';

describe('Roles Decorator', () => {
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
  });

  // DECORATOR-UNIT-01

  it('should attach a single role to method metadata', () => {
    class TestController {
      @Roles(UserRole.ADMIN)
      adminOnly(): void {}
    }

    const roles = reflector.get<UserRole[]>(
      ROLES_KEY,
      TestController.prototype.adminOnly,
    );

    expect(roles).toEqual([
      UserRole.ADMIN,
    ]);
  });

  // DECORATOR-UNIT-02

  it('should attach multiple roles to method metadata', () => {
    class TestController {
      @Roles(
        UserRole.ADMIN,
        UserRole.HOST,
      )
      sharedAccess(): void {}
    }

    const roles = reflector.get<UserRole[]>(
      ROLES_KEY,
      TestController.prototype.sharedAccess,
    );

    expect(roles).toEqual([
      UserRole.ADMIN,
      UserRole.HOST,
    ]);
  });

  // DECORATOR-UNIT-03

  it('should attach role metadata at controller level', () => {
    @Roles(UserRole.HOST)
    class TestController {}

    const roles = reflector.get<UserRole[]>(
      ROLES_KEY,
      TestController,
    );

    expect(roles).toEqual([
      UserRole.HOST,
    ]);
  });
});
