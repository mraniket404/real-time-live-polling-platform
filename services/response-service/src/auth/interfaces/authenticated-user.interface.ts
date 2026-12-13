import { UserRole } from '../enums/user-role.enum';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  expiresAt: number;
}