import { useEffect, useState } from 'react';
import {
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';

import { useAuth } from '../../hooks/use-auth';
import { useDebounce } from '../../hooks/use-debounce';
import {
  useAdminUsers,
  useAdminUserStatistics,
} from '../../features/admin/admin.hooks';

import { formatDate } from '../../utils/format-date';
import type { UserRole } from '../../types/auth.types';

const PAGE_SIZE = 10;

type RoleFilter = 'ALL' | UserRole;

const roleStyles: Record<UserRole, string> = {
  ADMIN: 'bg-clay text-forest',
  HOST: 'bg-pear text-forest',
  PARTICIPANT: 'bg-soft text-muted',
};

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('ALL');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search.trim(), 400);
  const isSearchPending =
    search.trim() !== debouncedSearch;

  const statisticsQuery = useAdminUserStatistics();
  const usersQuery = useAdminUsers({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    role: role === 'ALL' ? undefined : role,
  });

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;
  const isUpdating =
    usersQuery.isFetching || isSearchPending;

  const firstName =
    user?.name.trim().split(/\s+/)[0] || 'there';

  useEffect(() => {
    if (
      !usersQuery.isPlaceholderData &&
      !usersQuery.isFetching &&
      meta &&
      page > Math.max(1, meta.totalPages)
    ) {
      setPage(Math.max(1, meta.totalPages));
    }
  }, [
    meta,
    page,
    usersQuery.isPlaceholderData,
    usersQuery.isFetching,
  ]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleChange = (value: RoleFilter) => {
    setRole(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setRole('ALL');
    setPage(1);
  };

  const hasFilters =
    Boolean(search.trim()) || role !== 'ALL';

  const statistics = [
    {
      label: 'Total users',
      value: statisticsQuery.data?.total,
      icon: Users,
      background: 'bg-forest text-white',
    },
    {
      label: 'Administrators',
      value: statisticsQuery.data?.admin,
      icon: ShieldCheck,
      background: 'bg-clay text-forest',
    },
    {
      label: 'Hosts',
      value: statisticsQuery.data?.host,
      icon: UserRound,
      background: 'bg-pear text-forest',
    },
    {
      label: 'Participants',
      value: statisticsQuery.data?.participant,
      icon: Users,
      background: 'bg-soft text-forest',
    },
  ];

  return (
    <DashboardLayout>
      <div className="w-full min-w-0 space-y-7 sm:space-y-10">
        <header className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Administration
          </p>
          <h1 className="responsive-heading break-words font-bold text-forest">
            Hello, {firstName}.
          </h1>
        </header>

        {statisticsQuery.isError ? (
          <ErrorState
            title="Unable to load user statistics"
            message="We couldn't load the user totals. Please try again."
            onRetry={() => void statisticsQuery.refetch()}
            isRetrying={statisticsQuery.isFetching}
          />
        ) : (
          <section
            aria-label="User statistics"
            className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {statistics.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.label}
                  className="min-w-0 rounded-3xl bg-white p-4 sm:p-5"
                >
                  <div
                    className={`mb-4 flex size-11 items-center justify-center rounded-2xl ${item.background}`}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    {item.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-forest">
                    {statisticsQuery.isPending
                      ? '--'
                      : item.value ?? 0}
                  </p>
                </article>
              );
            })}
          </section>
        )}

        <section
          aria-labelledby="users-heading"
          className="min-w-0 space-y-5"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="users-heading"
                className="font-display text-2xl font-bold tracking-tight text-forest sm:text-3xl"
              >
                Users
              </h2>
              <p className="mt-1 text-sm text-muted">
                Search and review registered accounts.
              </p>
            </div>
            {meta && (
              <span className="rounded-full bg-soft px-3 py-2 text-xs font-bold text-muted">
                {meta.total} {meta.total === 1 ? 'user' : 'users'}
              </span>
            )}
          </div>

          <div className="grid min-w-0 gap-3 rounded-3xl bg-white p-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-5">
            <Input
              label="Search"
              value={search}
              onChange={(event) =>
                handleSearchChange(event.target.value)
              }
              placeholder="Search name or email"
              leftIcon={<Search size={18} aria-hidden="true" />}
            />
            <div className="w-full space-y-2">
              <label
                htmlFor="role-filter"
                className="block text-sm font-bold text-forest"
              >
                Role
              </label>
              <select
                id="role-filter"
                value={role}
                onChange={(event) =>
                  handleRoleChange(
                    event.target.value as RoleFilter,
                  )
                }
                className="min-h-14 w-full rounded-2xl border border-line bg-porcelain px-4 text-sm text-forest focus:border-forest focus:outline-none focus:ring-4 focus:ring-pear/40"
              >
                <option value="ALL">All roles</option>
                <option value="ADMIN">Admin</option>
                <option value="HOST">Host</option>
                <option value="PARTICIPANT">Participant</option>
              </select>
            </div>
          </div>

          <div
            role="status"
            className="min-h-5 text-xs text-muted"
          >
            {isUpdating &&
              !usersQuery.isPending &&
              'Updating users...'}
          </div>

          {usersQuery.isPending && (
            <div
              role="status"
              aria-label="Loading users"
              className="space-y-3 rounded-3xl bg-white p-5"
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-2xl bg-soft"
                />
              ))}
            </div>
          )}

          {usersQuery.isError && (
            <ErrorState
              title="Unable to load users"
              message="We couldn't load the user directory. Please try again."
              onRetry={() => void usersQuery.refetch()}
              isRetrying={usersQuery.isFetching}
            />
          )}

          {usersQuery.isSuccess && users.length === 0 && (
            <EmptyState
              icon={<Users size={30} />}
              title={hasFilters ? 'No matching users' : 'No users yet'}
              description={
                hasFilters
                  ? 'Try a different search or clear your filters.'
                  : 'Registered users will appear here.'
              }
              actionLabel={hasFilters ? 'Clear filters' : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          )}

          {usersQuery.isSuccess && users.length > 0 && (
            <div
              aria-busy={isUpdating}
              className={`overflow-hidden rounded-3xl bg-white transition-opacity ${
                isUpdating ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                      <th className="px-5 py-4 font-bold">Name</th>
                      <th className="px-5 py-4 font-bold">Email</th>
                      <th className="px-5 py-4 font-bold">Role</th>
                      <th className="px-5 py-4 font-bold">Registered</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((adminUser) => (
                      <tr
                        key={adminUser.id}
                        className="border-b border-line last:border-0"
                      >
                        <td className="px-5 py-4 font-bold text-forest">
                          {adminUser.name}
                        </td>
                        <td className="px-5 py-4 text-sm text-muted">
                          {adminUser.email}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${roleStyles[adminUser.role]}`}
                          >
                            {adminUser.role.charAt(0) +
                              adminUser.role.slice(1).toLowerCase()}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted">
                          {formatDate(adminUser.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {usersQuery.isSuccess && meta && users.length > 0 && (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={meta.limit}
              itemLabel={meta.total === 1 ? 'user' : 'users'}
              disabled={isUpdating}
              onPageChange={setPage}
            />
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}