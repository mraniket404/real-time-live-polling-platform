import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query';

import { adminApi } from '../../api/admin.api';
import { QUERY_KEYS } from '../../constants/query-keys';
import type { AdminUserFilters } from '../../types/admin.types';

export function useAdminUserStatistics() {
  return useQuery({
    queryKey: QUERY_KEYS.admin.statistics(),
    queryFn: () => adminApi.getUserStatistics(),
  });
}

export function useAdminUsers(
  filters: AdminUserFilters = {},
) {
  return useQuery({
    queryKey: QUERY_KEYS.admin.users(filters),
    queryFn: () => adminApi.getUsers(filters),
    placeholderData: keepPreviousData,
  });
}
