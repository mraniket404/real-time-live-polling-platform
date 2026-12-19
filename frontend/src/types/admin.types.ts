import type { UserRole } from './auth.types';
import type { PaginationMeta } from './api.types';

export interface AdminUserStatistics {
  total: number;
  admin: number;
  host: number;
  participant: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AdminUserFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
}

export interface PaginatedAdminUsers {
  data: AdminUser[];
  meta: PaginationMeta;
}
