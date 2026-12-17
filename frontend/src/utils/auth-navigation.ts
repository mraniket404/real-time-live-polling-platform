import {
  USER_ROLES,
} from '../types/auth.types';

import type {
  UserRole,
} from '../types/auth.types';

export function getRoleHomePath(
  role: UserRole,
): string {
  switch (role) {
    case USER_ROLES.ADMIN:
      return '/admin';

    case USER_ROLES.HOST:
      return '/host/dashboard';

    case USER_ROLES.PARTICIPANT:
      return '/participant/dashboard';

    default:
      return '/unauthorized';
  }
}