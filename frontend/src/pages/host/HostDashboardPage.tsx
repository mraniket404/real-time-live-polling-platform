
import {
  useEffect,
  useState,
} from 'react';

import {
  Presentation,
  Layers,
  SearchX,
  Plus,
} from 'lucide-react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Pagination } from '../../components/ui/Pagination';

import { useAuth } from '../../hooks/use-auth';
import { useDebounce } from '../../hooks/use-debounce';

import { useSessions } from '../../features/sessions/session.hooks';

import { SessionStats } from '../../features/sessions/components/SessionStats';
import { SessionCard } from '../../features/sessions/components/SessionCard';

import {
  SessionFilters,
} from '../../features/sessions/components/SessionFilters';

import type {
  SessionFilterStatus,
} from '../../features/sessions/components/SessionFilters';

const PAGE_SIZE = 6;

export function HostDashboardPage() {
  const navigate = useNavigate();

  const { user } = useAuth();

  const [search, setSearch] = useState('');

  const [status, setStatus] =
    useState<SessionFilterStatus>('ALL');

  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(
    search.trim(),
    400,
  );

  const isSearchPending =
    search.trim() !== debouncedSearch;

  const sessionQuery = useSessions({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    status:
      status === 'ALL'
        ? undefined
        : status,
  });

  const sessions =
    sessionQuery.data?.data ?? [];

  const meta =
    sessionQuery.data?.meta;

  const isUpdating =
    sessionQuery.isFetching ||
    isSearchPending;

  const firstName =
    user?.name.trim().split(/\s+/)[0] ||
    'there';

  const handleSearchChange = (
    value: string,
  ) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (
    value: SessionFilterStatus,
  ) => {
    setStatus(value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setPage(1);
  };

  const hasFilters =
    Boolean(search.trim()) ||
    status !== 'ALL';

  useEffect(() => {
    if (
      !sessionQuery.isPlaceholderData &&
      !sessionQuery.isFetching &&
      meta &&
      page > Math.max(1, meta.totalPages)
    ) {
      setPage(
        Math.max(1, meta.totalPages),
      );
    }
  }, [
    meta,
    page,
    sessionQuery.isPlaceholderData,
    sessionQuery.isFetching,
  ]);

  return (
    <DashboardLayout>

      <div className="w-full min-w-0 space-y-7 sm:space-y-10">

        {/* Welcome section */}

        <header className="min-w-0">

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Your workspace
          </p>

          <h1 className="responsive-heading break-words font-bold text-forest">
            Hello, {firstName}.
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Make your next conversation count.
          </p>

        </header>

        {/* Hero section */}

        <section className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8 lg:p-10">

          {/* Decorative circles */}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full border border-pear/15 sm:size-96"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -right-16 -z-10 size-80 rounded-full border border-pear/15"
          />

          <div className="relative max-w-2xl">

            <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-pear text-forest sm:size-14">

              <Presentation
                size={26}
                aria-hidden="true"
              />

            </div>

            <h2 className="font-display text-[clamp(1.75rem,4vw,3.5rem)] font-bold leading-tight tracking-tight">

              Make every voice{' '}

              <span className="text-pear">
                count.
              </span>

            </h2>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">

              Manage your live sessions, connect
              with your audience and turn every
              response into meaningful insights.

            </p>

            {/* Create session button */}

            <Link
              to="/host/sessions/new"
              className="mt-7 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-pear px-6 py-3 text-sm font-bold text-forest transition-colors hover:bg-pear-hover sm:w-auto"
            >

              <Plus
                size={20}
                className="shrink-0"
                aria-hidden="true"
              />

              Create session

            </Link>

          </div>

        </section>

        {/* Real session statistics */}

        <SessionStats />

        {/* Session management */}

        <section
          aria-labelledby="my-sessions-heading"
          className="min-w-0 space-y-5"
        >

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

            <div className="min-w-0">

              <h2
                id="my-sessions-heading"
                className="font-display text-2xl font-bold tracking-tight text-forest sm:text-3xl"
              >
                My sessions
              </h2>

              <p className="mt-1 text-sm text-muted">
                Find and manage your sessions.
              </p>

            </div>

            {meta && (
              <span className="rounded-full bg-soft px-3 py-2 text-xs font-bold text-muted">

                {meta.total}{' '}

                {meta.total === 1
                  ? 'session'
                  : 'sessions'}

              </span>
            )}

          </div>

          {/* Search and filters */}

          <SessionFilters
            search={search}
            status={status}
            onSearchChange={handleSearchChange}
            onStatusChange={handleStatusChange}
          />

          {/* Background update indicator */}

          <div
            role="status"
            className="min-h-5 text-xs text-muted"
          >

            {isUpdating &&
              !sessionQuery.isPending &&
              'Updating sessions...'}

          </div>

          {/* Loading state */}

          {sessionQuery.isPending && (
            <div
              role="status"
              aria-label="Loading sessions"
              className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
            >

              {Array.from({
                length: PAGE_SIZE,
              }).map((_, index) => (
                <div
                  key={index}
                  className="min-w-0 animate-pulse space-y-4 rounded-3xl bg-white p-5"
                >

                  <div className="size-12 rounded-2xl bg-soft" />

                  <div className="h-6 w-3/4 rounded-lg bg-soft" />

                  <div className="h-4 w-full rounded-lg bg-soft" />

                  <div className="h-4 w-2/3 rounded-lg bg-soft" />

                  <div className="h-12 rounded-2xl bg-soft" />

                </div>
              ))}

            </div>
          )}

          {/* Error state */}

          {sessionQuery.isError && (
            <ErrorState
              title="Unable to load sessions"
              message="We couldn't load your sessions. Please try again."
              onRetry={() =>
                void sessionQuery.refetch()
              }
              isRetrying={
                sessionQuery.isFetching
              }
            />
          )}

          {/* Empty state */}

          {sessionQuery.isSuccess &&
            sessions.length === 0 && (
              <EmptyState
                icon={
                  hasFilters
                    ? <SearchX size={30} />
                    : <Layers size={30} />
                }
                title={
                  hasFilters
                    ? 'No matching sessions'
                    : 'No sessions yet'
                }
                description={
                  hasFilters
                    ? 'Try a different search or clear your filters.'
                    : 'Create your first session and start engaging your audience.'
                }
                actionLabel={
                  hasFilters
                    ? 'Clear filters'
                    : 'Create session'
                }
                onAction={
                  hasFilters
                    ? handleClearFilters
                    : () =>
                        navigate(
                          '/host/sessions/new',
                        )
                }
              />
            )}

          {/* Session cards */}

          {sessionQuery.isSuccess &&
            sessions.length > 0 && (
              <div
                aria-busy={isUpdating}
                className={`
                  grid min-w-0 grid-cols-1
                  gap-3 transition-opacity
                  sm:gap-5 md:grid-cols-2
                  xl:grid-cols-3
                  ${
                    isUpdating
                      ? 'opacity-70'
                      : 'opacity-100'
                  }
                `}
              >

                {sessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                  />
                ))}

              </div>
            )}

          {/* Pagination */}

          {sessionQuery.isSuccess &&
            meta &&
            sessions.length > 0 && (
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                total={meta.total}
                limit={meta.limit}
                disabled={isUpdating}
                onPageChange={setPage}
              />
            )}

        </section>

      </div>

    </DashboardLayout>
  );
}
