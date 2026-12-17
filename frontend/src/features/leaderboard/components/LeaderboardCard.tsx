import { useState } from 'react';

import {
  Trophy,
  Users,
  Target,
  Clock3,
  RefreshCw,
  Medal,
} from 'lucide-react';

import {
  useLeaderboard,
} from '../leaderboard.hooks';

import {
  Button,
} from '../../../components/ui/Button';

import {
  Spinner,
} from '../../../components/ui/Spinner';

import {
  Pagination,
} from '../../../components/ui/Pagination';

import {
  ErrorState,
} from '../../../components/common/ErrorState';

import {
  EmptyState,
} from '../../../components/common/EmptyState';

import {
  getErrorMessage,
} from '../../../utils/api-error';

import type {
  LeaderboardEntry,
} from '../../../types/leaderboard.types';

interface LeaderboardCardProps {
  sessionId: string;
  enabled?: boolean;
}

const PAGE_SIZE = 10;

function formatResponseTime(
  milliseconds: number | null,
): string {
  if (milliseconds === null) {
    return '—';
  }

  return `${(
    milliseconds / 1000
  ).toFixed(1)}s`;
}

function getInitials(
  name: string,
): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase(),
    )
    .join('');
}

function Podium({
  entries,
}: {
  entries: LeaderboardEntry[];
}) {
  const positions = [
    entries[1],
    entries[0],
    entries[2],
  ];

  return (
    <div className="mt-8 grid min-w-0 grid-cols-3 items-end gap-2 sm:gap-4">

      {positions.map((entry, index) => {
        if (!entry) {
          return (
            <div key={`empty-${index}`} />
          );
        }

        const isFirst = index === 1;

        const height =
          index === 1
            ? 'h-28 sm:h-36'
            : index === 0
              ? 'h-20 sm:h-24'
              : 'h-16 sm:h-20';

        const color =
          index === 1
            ? 'bg-pear'
            : index === 0
              ? 'bg-clay'
              : 'bg-white';

        return (
          <div
            key={entry.participantId}
            className="flex min-w-0 flex-col items-center text-center"
          >

            {isFirst && (
              <Trophy
                size={24}
                className="mb-3 text-pear"
              />
            )}

            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-forest sm:size-16 sm:text-xl ${color}`}
            >

              {getInitials(
                entry.participantName,
              )}

            </div>

            <p className="mt-3 w-full break-words text-xs font-bold text-white sm:text-sm">

              {entry.participantName}

            </p>

            <p className="mt-1 break-all text-xs font-bold text-pear sm:text-sm">

              {entry.totalScore} pts

            </p>

            <div
              className={`mt-4 flex w-full items-center justify-center rounded-t-2xl font-display text-3xl font-bold text-forest sm:text-5xl ${height} ${color}`}
            >

              {entry.rank}

            </div>

          </div>
        );
      })}

    </div>
  );
}

export function LeaderboardCard({
  sessionId,
  enabled = true,
}: LeaderboardCardProps) {
  const [page, setPage] =
    useState(1);

  const leaderboardQuery =
    useLeaderboard(
      sessionId,
      page,
      PAGE_SIZE,
      enabled,
    );

  if (!enabled) {
    return null;
  }

  if (leaderboardQuery.isPending) {
    return (
      <div
        role="status"
        className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-3xl bg-white"
      >

        <Spinner size="lg" />

        <p className="text-sm text-muted">

          Loading leaderboard...

        </p>

      </div>
    );
  }

  if (leaderboardQuery.isError) {
    return (
      <ErrorState
        title="Unable to load leaderboard"
        message={getErrorMessage(
          leaderboardQuery.error,
        )}
        onRetry={() =>
          void leaderboardQuery.refetch()
        }
        isRetrying={
          leaderboardQuery.isFetching
        }
      />
    );
  }

  const leaderboard =
    leaderboardQuery.data;

  if (!leaderboard) {
    return null;
  }

  const entries =
    leaderboard.data;

  const isLive =
    leaderboard.sessionStatus === 'LIVE';

  return (
    <section className="w-full min-w-0 space-y-4">

      {/* Leaderboard header */}

      <div className="min-w-0 overflow-hidden rounded-[2rem] bg-forest px-4 pt-6 text-white sm:px-8 sm:pt-8">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <Trophy
              size={22}
              className="shrink-0 text-pear"
            />

            <p className="text-xs font-bold uppercase tracking-widest text-pear">

              {isLive
                ? 'Live leaderboard'
                : 'Quiz leaderboard'}

            </p>

          </div>

          <Button
            type="button"
            variant="accent"
            size="sm"
            isLoading={
              leaderboardQuery.isFetching
            }
            leftIcon={
              <RefreshCw size={16} />
            }
            onClick={() =>
              void leaderboardQuery.refetch()
            }
          >

            Refresh

          </Button>

        </div>

        <h2 className="mt-6 break-words font-display text-3xl font-bold leading-tight sm:text-4xl">

          The race to the top.

        </h2>

        <p className="mt-3 break-words text-sm text-white/70">

          {leaderboard.sessionTitle}

        </p>

        {leaderboard.meta.page === 1 &&
          !leaderboardQuery.isPlaceholderData &&
          leaderboard.totalQuizPolls > 0 &&
          entries.length > 0 && (
            <Podium
              entries={entries.slice(0, 3)}
            />
          )}

        {(leaderboard.meta.page !== 1 ||
          leaderboardQuery.isPlaceholderData ||
          leaderboard.totalQuizPolls === 0 ||
          entries.length === 0) && (
            <div className="h-6" />
          )}

      </div>

      {/* Summary cards */}

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="min-w-0 rounded-2xl bg-pear p-4">

          <Users
            size={22}
            className="text-forest"
          />

          <p className="mt-3 text-xs font-semibold text-forest">

            Participants

          </p>

          <p className="mt-1 break-all font-display text-2xl font-bold text-forest">

            {leaderboard.totalParticipants}

          </p>

        </div>

        <div className="min-w-0 rounded-2xl bg-clay p-4">

          <Target
            size={22}
            className="text-forest"
          />

          <p className="mt-3 text-xs font-semibold text-forest">

            Quiz questions

          </p>

          <p className="mt-1 break-all font-display text-2xl font-bold text-forest">

            {leaderboard.totalQuizPolls}

          </p>

        </div>

        <div className="min-w-0 rounded-2xl border border-line bg-white p-4">

          <Medal
            size={22}
            className="text-forest"
          />

          <p className="mt-3 text-xs font-semibold text-muted">

            Maximum score

          </p>

          <p className="mt-1 break-all font-display text-2xl font-bold text-forest">

            {leaderboard.maximumScore}

          </p>

        </div>

      </div>

      {/* Empty states */}

      {leaderboard.totalQuizPolls === 0 ? (
        <EmptyState
          icon={<Trophy size={30} />}
          title="No quiz results yet"
          description="Quiz rankings will become available when eligible quiz questions are opened or completed."
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Users size={30} />}
          title="No participants yet"
          description="Participants will appear here when they join the session."
        />
      ) : (
        <div className="min-w-0 rounded-[2rem] border border-line bg-white p-4 sm:p-6">

          <h3 className="font-display text-xl font-bold text-forest">

            Participant rankings

          </h3>

          <p className="mt-2 text-xs leading-relaxed text-muted">

            Ranked by total quiz score.

            Participants with equal scores
            share the same rank.

          </p>

          <div
            aria-busy={
              leaderboardQuery.isFetching
            }
            className="mt-5 divide-y divide-line"
          >

            {entries.map((entry) => (
              <article
                key={entry.participantId}
                className="flex min-w-0 flex-wrap items-center gap-3 py-4"
              >

                <span className="w-8 shrink-0 text-sm font-bold text-muted">

                  #{entry.rank}

                </span>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-forest ${
                    entry.rank === 1
                      ? 'bg-pear'
                      : entry.rank === 2
                        ? 'bg-clay'
                        : 'bg-canvas'
                  }`}
                >

                  {getInitials(
                    entry.participantName,
                  )}

                </div>

                <div className="min-w-0 flex-1">

                  <p className="break-words text-sm font-bold text-forest">

                    {entry.participantName}

                  </p>

                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">

                    <span>

                      {entry.correctAnswers}/
                      {entry.attemptedQuestions}
                      {' '}correct

                    </span>

                    <span className="inline-flex items-center gap-1">

                      <Clock3 size={12} />

                      {formatResponseTime(
                        entry.averageResponseTimeMs,
                      )}

                    </span>

                  </div>

                </div>

                <div className="ml-auto max-w-full text-right">

                  <p className="break-all font-display text-xl font-bold text-forest">

                    {entry.totalScore}

                  </p>

                  <p className="text-xs text-muted">

                    points

                  </p>

                </div>

              </article>
            ))}

          </div>

          {leaderboard.meta.totalPages > 1 && (
            <div className="mt-4">

              <Pagination
                page={leaderboard.meta.page}
                totalPages={
                  leaderboard.meta.totalPages
                }
                total={leaderboard.meta.total}
                limit={leaderboard.meta.limit}
                disabled={
                  leaderboardQuery.isFetching ||
                  leaderboardQuery.isPlaceholderData
                }
                onPageChange={setPage}
              />

            </div>
          )}

        </div>
      )}

    </section>
  );
}