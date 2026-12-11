import { UserRole } from '../../users/enums/user-role.enum';

export interface JwtPayload {
  sub: string;

  role: UserRole;

  iat?: number;

  exp?: number;

  iss?: string;

  aud?: string;
}