import { authApiClient } from './api-client';

import type {
  AdminUserFilters,
  AdminUserStatistics,
  PaginatedAdminUsers,
} from '../types/admin.types';

export const adminApi = {
  async getUserStatistics(): Promise<AdminUserStatistics> {
    const response =
      await authApiClient.get<AdminUserStatistics>(
        '/auth/admin/users/statistics',
      );

    return response.data;
  },

  async getUsers(
    filters: AdminUserFilters = {},
  ): Promise<PaginatedAdminUsers> {
    const response =
      await authApiClient.get<PaginatedAdminUsers>(
        '/auth/admin/users',
        {
          params: {
            page: filters.page ?? 1,
            limit: filters.limit ?? 10,
            search: filters.search?.trim() || undefined,
            role: filters.role,
          },
        },
      );

    return response.data;
  },
};
