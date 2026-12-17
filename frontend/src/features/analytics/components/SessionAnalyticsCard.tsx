import { useState } from 'react';

import {
  Activity,
  Users,
  MessageSquare,
  Clock3,
  Trophy,
  Download,
  RefreshCw,
  SlidersHorizontal,
  BarChart3,
  Target,
  ChevronDown,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import { toast } from 'sonner';

import {
  useSessionAnalytics,
} from '../analytics.hooks';

import {
  analyticsApi,
} from '../../../api/analytics.api';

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
  StatusBadge,
} from '../../../components/ui/StatusBadge';

import {
  exportCsv,
} from '../../../utils/export-csv';

import {
  getErrorMessage,
} from '../../../utils/api-error';

import type {
  AnalyticsFilters,
  PollAnalyticsSummary,
} from '../../../types/analytics.types';

import type {
  PollType,
  PollStatus,
} from '../../../types/poll.types';

import type {
  ReactNode,
} from 'react';

interface SessionAnalyticsCardProps {
  sessionId: string;
  enabled?: boolean;
}

interface FilterState {
  pollType: PollType | '';
  pollStatus: PollStatus | '';
  from: string;
  to: string;
}

interface MetricCardProps {
  label: string;
  value: string | number;
  description?: string;
  icon: ReactNode;
  variant?: 'pear' | 'clay' | 'white';
}

const PAGE_SIZE = 10;
const EXPORT_PAGE_SIZE = 100;

const INITIAL_FILTERS: FilterState = {
  pollType: '',
  pollStatus: '',
  from: '',
  to: '',
};

const CHART_COLORS = [
  '#19251F',
  '#D4F568',
  '#E9BCA0',
  '#8EAE96',
];

const SELECT_CLASS =
  'min-h-12 w-full min-w-0 appearance-none rounded-xl border border-line bg-canvas px-3 py-3 pr-9 text-base font-semibold text-forest outline-none focus:border-forest focus:ring-2 focus:ring-pear';

const INPUT_CLASS =
  'min-h-12 w-full min-w-0 rounded-xl border border-line bg-canvas px-3 py-3 text-base text-forest outline-none focus:border-forest focus:ring-2 focus:ring-pear';

function formatNumber(
  value: number,
): string {
  return new Intl.NumberFormat(
    'en-IN',
  ).format(value);
}

function formatPercentage(
  value: number | null,
): string {
  if (value === null) {
    return '—';
  }

  return `${value.toFixed(1)}%`;
}

function formatResponseTime(
  milliseconds: number | null,
): string {
  if (milliseconds === null) {
    return '—';
  }

  return `${(
    milliseconds / 1000
  ).toFixed(2)}s`;
}

function MetricCard({
  label,
  value,
  description,
  icon,
  variant = 'white',
}: MetricCardProps) {
  const background = {
    pear: 'bg-pear',
    clay: 'bg-clay',
    white: 'border border-line bg-white',
  }[variant];

  return (
    <article
      className={`min-w-0 rounded-3xl p-4 sm:p-5 ${background}`}
    >
      <div className="text-forest">
        {icon}
      </div>

      <p className="mt-4 break-words text-xs font-semibold text-forest">
        {label}
      </p>

      <p className="mt-2 break-all font-display text-2xl font-bold text-forest sm:text-3xl">
        {value}
      </p>

      {description && (
        <p className="mt-2 break-words text-xs leading-relaxed text-forest/70">
          {description}
        </p>
      )}
    </article>
  );
}

function ProgressBar({
  value,
}: {
  value: number;
}) {
  const safeValue = Math.max(
    0,
    Math.min(100, value),
  );

  return (
    <div
      role="progressbar"
      aria-label="Participation percentage"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
      className="h-2.5 w-full overflow-hidden rounded-full bg-soft"
    >
      <div
        className="h-full rounded-full bg-forest transition-all duration-500"
        style={{
          width: `${safeValue}%`,
        }}
      />
    </div>
  );
}

export function SessionAnalyticsCard({
  sessionId,
  enabled = true,
}: SessionAnalyticsCardProps) {
  const [page, setPage] =
    useState(1);

  const [draftFilters, setDraftFilters] =
    useState<FilterState>({
      ...INITIAL_FILTERS,
    });

  const [appliedFilters, setAppliedFilters] =
    useState<AnalyticsFilters>({});

  const [filterError, setFilterError] =
    useState('');

  const [showFilters, setShowFilters] =
    useState(false);

  const [isExporting, setIsExporting] =
    useState(false);

  const analyticsQuery =
    useSessionAnalytics(
      sessionId,
      {
        ...appliedFilters,
        page,
        limit: PAGE_SIZE,
        topLimit: 5,
      },
      enabled,
    );

  const analytics =
    analyticsQuery.data;

  // Apply filters only after explicit
  // user interaction.

  const handleApplyFilters = () => {
    setFilterError('');

    if (
      draftFilters.from &&
      draftFilters.to &&
      draftFilters.from > draftFilters.to
    ) {
      setFilterError(
        'Start date must be before or equal to end date.',
      );

      return;
    }

    const filters: AnalyticsFilters = {};

    if (draftFilters.pollType) {
      filters.pollType =
        draftFilters.pollType;
    }

    if (draftFilters.pollStatus) {
      filters.pollStatus =
        draftFilters.pollStatus;
    }

    // Convert local calendar dates
    // into timezone-aware ISO timestamps.

    if (draftFilters.from) {
      const fromDate = new Date(
        `${draftFilters.from}T00:00:00`,
      );

      if (
        Number.isNaN(fromDate.getTime())
      ) {
        setFilterError(
          'Invalid start date.',
        );

        return;
      }

      filters.from =
        fromDate.toISOString();
    }

    if (draftFilters.to) {
      const toDate = new Date(
        `${draftFilters.to}T23:59:59.999`,
      );

      if (
        Number.isNaN(toDate.getTime())
      ) {
        setFilterError(
          'Invalid end date.',
        );

        return;
      }

      filters.to =
        toDate.toISOString();
    }

    setPage(1);
    setAppliedFilters(filters);
    setShowFilters(false);
  };

  const handleResetFilters = () => {
    setDraftFilters({
      ...INITIAL_FILTERS,
    });

    setAppliedFilters({});
    setFilterError('');
    setPage(1);
  };

  const activeFilterCount =
    Object.keys(appliedFilters).length;

  // Export all filtered poll analytics,
  // not only the currently visible page.

  const handleExport = async () => {
    if (
      isExporting ||
      !analytics ||
      analyticsQuery.isPlaceholderData
    ) {
      return;
    }

    setIsExporting(true);

    try {
      const firstPage =
        await analyticsApi.getSessionAnalytics(
          sessionId,
          {
            ...appliedFilters,
            page: 1,
            limit: EXPORT_PAGE_SIZE,
            topLimit: 5,
          },
        );

      const allPolls =
        new Map<string, PollAnalyticsSummary>();

      firstPage.polls.forEach((poll) => {
        allPolls.set(
          poll.pollId,
          poll,
        );
      });

      const totalPages =
        firstPage.meta.totalPages;

      // Sequential requests avoid sending
      // a large burst of API requests.

      for (
        let exportPage = 2;
        exportPage <= totalPages;
        exportPage += 1
      ) {
        const result =
          await analyticsApi.getSessionAnalytics(
            sessionId,
            {
              ...appliedFilters,
              page: exportPage,
              limit: EXPORT_PAGE_SIZE,
              topLimit: 5,
            },
          );

        result.polls.forEach((poll) => {
          allPolls.set(
            poll.pollId,
            poll,
          );
        });
      }

      const polls = Array.from(
        allPolls.values(),
      );

      if (polls.length === 0) {
        toast.info(
          'No question analytics available to export.',
        );

        return;
      }

      exportCsv(
        `livepoll-analytics-${sessionId}.csv`,

        [
          'Session',
          'Question Position',
          'Question',
          'Poll Type',
          'Status',
          'Quiz',
          'Eligible Participants',
          'Total Responses',
          'Unanswered Participants',
          'Participation Rate (%)',
          'Average Response Time (ms)',
          'Quiz Accuracy (%)',
        ],

        polls.map((poll) => [
          firstPage.sessionTitle,
          poll.position,
          poll.question,
          poll.type,
          poll.status,
          poll.isQuiz,
          poll.totalParticipants,
          poll.totalResponses,
          poll.unansweredParticipants,
          poll.participationRate,
          poll.averageResponseTimeMs,
          poll.quizAccuracyRate,
        ]),
      );

      toast.success(
        `${polls.length} questions exported successfully.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error),
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (!enabled) {
    return null;
  }

  // Prepare chart data using
  // actual backend analytics.

  const participationData =
    analytics?.polls.map((poll) => ({
      name: `Q${poll.position}`,
      participation: poll.participationRate,
      question: poll.question,
    })) ?? [];

  const distributionData = analytics
    ? [
        {
          name: 'Single choice',
          value:
            analytics.pollTypeDistribution
              .singleChoice,
        },
        {
          name: 'Multiple choice',
          value:
            analytics.pollTypeDistribution
              .multipleChoice,
        },
        {
          name: 'Rating',
          value:
            analytics.pollTypeDistribution
              .rating,
        },
        {
          name: 'Short text',
          value:
            analytics.pollTypeDistribution
              .shortText,
        },
      ]
    : [];

  const hasDistribution =
    distributionData.some(
      (item) => item.value > 0,
    );

  return (
    <section
      aria-label="Session analytics"
      className="w-full min-w-0 space-y-5"
    >

      {/* Analytics header */}

      <div className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 -z-10 size-64 rounded-full border border-pear/20"
        />

        <div className="flex items-center gap-2">

          <Activity
            size={22}
            className="shrink-0 text-pear"
          />

          <p className="text-xs font-bold uppercase tracking-widest text-pear">
            Session intelligence
          </p>

        </div>

        <h2 className="mt-5 break-words font-display text-3xl font-bold leading-tight sm:text-4xl">

          Beyond the answers.

        </h2>

        <p className="mt-3 text-sm leading-relaxed text-white/70">

          Understand participation,
          engagement and quiz performance.

        </p>

        <div className="mt-6 flex flex-wrap gap-2">

          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={
              !analytics ||
              analyticsQuery.isPlaceholderData ||
              analyticsQuery.isError ||
              isExporting
            }
            isLoading={isExporting}
            leftIcon={
              <Download size={17} />
            }
            onClick={() =>
              void handleExport()
            }
          >

            Export CSV

          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={
              analyticsQuery.isFetching
            }
            leftIcon={
              <RefreshCw size={17} />
            }
            onClick={() =>
              void analyticsQuery.refetch()
            }
          >

            Refresh

          </Button>

        </div>

        {analytics && (
          <p className="mt-4 text-xs text-white/60">

            Updated{' '}

            {new Date(
              analytics.generatedAt,
            ).toLocaleTimeString()}

          </p>
        )}

      </div>

      {/* Filters */}

      <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-5">

        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="analytics-filters"
          onClick={() =>
            setShowFilters(
              (current) => !current,
            )
          }
          className="flex min-h-11 w-full min-w-0 items-center gap-3 text-left"
        >

          <SlidersHorizontal
            size={20}
            className="shrink-0 text-forest"
          />

          <span className="min-w-0 flex-1 font-bold text-forest">

            Analytics filters

          </span>

          {activeFilterCount > 0 && (
            <span className="rounded-full bg-pear px-2.5 py-1 text-xs font-bold text-forest">

              {activeFilterCount}

            </span>
          )}

          <ChevronDown
            size={18}
            className={`shrink-0 text-muted transition-transform ${
              showFilters
                ? 'rotate-180'
                : ''
            }`}
          />

        </button>

        {showFilters && (
          <div
            id="analytics-filters"
            className="mt-4 space-y-4"
          >

            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

              {/* Poll type */}

              <div className="min-w-0">

                <label
                  htmlFor="analytics-poll-type"
                  className="mb-2 block text-sm font-bold text-forest"
                >

                  Poll type

                </label>

                <div className="relative">

                  <select
                    id="analytics-poll-type"
                    value={
                      draftFilters.pollType
                    }
                    onChange={(event) =>
                      setDraftFilters(
                        (current) => ({
                          ...current,
                          pollType:
                            event.target.value as
                              | PollType
                              | '',
                        }),
                      )
                    }
                    className={SELECT_CLASS}
                  >

                    <option value="">
                      All poll types
                    </option>

                    <option value="SINGLE_CHOICE">
                      Single choice
                    </option>

                    <option value="MULTIPLE_CHOICE">
                      Multiple choice
                    </option>

                    <option value="RATING">
                      Rating
                    </option>

                    <option value="SHORT_TEXT">
                      Short text
                    </option>

                  </select>

                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />

                </div>

              </div>

              {/* Poll status */}

              <div className="min-w-0">

                <label
                  htmlFor="analytics-poll-status"
                  className="mb-2 block text-sm font-bold text-forest"
                >

                  Poll status

                </label>

                <div className="relative">

                  <select
                    id="analytics-poll-status"
                    value={
                      draftFilters.pollStatus
                    }
                    onChange={(event) =>
                      setDraftFilters(
                        (current) => ({
                          ...current,
                          pollStatus:
                            event.target.value as
                              | PollStatus
                              | '',
                        }),
                      )
                    }
                    className={SELECT_CLASS}
                  >

                    <option value="">
                      All statuses
                    </option>

                    <option value="DRAFT">
                      Draft
                    </option>

                    <option value="OPEN">
                      Open
                    </option>

                    <option value="CLOSED">
                      Closed
                    </option>

                  </select>

                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />

                </div>

              </div>

              {/* From date */}

              <div className="min-w-0">

                <label
                  htmlFor="analytics-from"
                  className="mb-2 block text-sm font-bold text-forest"
                >

                  From date

                </label>

                <input
                  id="analytics-from"
                  type="date"
                  value={draftFilters.from}
                  max={
                    draftFilters.to ||
                    undefined
                  }
                  onChange={(event) =>
                    setDraftFilters(
                      (current) => ({
                        ...current,
                        from:
                          event.target.value,
                      }),
                    )
                  }
                  className={INPUT_CLASS}
                />

              </div>

              {/* To date */}

              <div className="min-w-0">

                <label
                  htmlFor="analytics-to"
                  className="mb-2 block text-sm font-bold text-forest"
                >

                  To date

                </label>

                <input
                  id="analytics-to"
                  type="date"
                  value={draftFilters.to}
                  min={
                    draftFilters.from ||
                    undefined
                  }
                  onChange={(event) =>
                    setDraftFilters(
                      (current) => ({
                        ...current,
                        to:
                          event.target.value,
                      }),
                    )
                  }
                  className={INPUT_CLASS}
                />

              </div>

            </div>

            <p className="text-xs leading-relaxed text-muted">

              Date filters apply to the time
              questions were opened, using
              your local timezone.

            </p>

            {filterError && (
              <p
                role="alert"
                className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
              >

                {filterError}

              </p>
            )}

            <div className="flex flex-wrap gap-2">

              <Button
                type="button"
                variant="primary"
                disabled={isExporting}
                onClick={handleApplyFilters}
              >

                Apply filters

              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isExporting}
                onClick={handleResetFilters}
              >

                Reset

              </Button>

            </div>

          </div>
        )}

      </div>

      {/* Loading */}

      {analyticsQuery.isPending && (
        <div
          role="status"
          className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-3xl bg-white"
        >

          <Spinner size="lg" />

          <p className="text-sm text-muted">

            Loading analytics...

          </p>

        </div>
      )}

      {/* Error */}

      {analyticsQuery.isError && (
        <ErrorState
          title="Unable to load analytics"
          message={getErrorMessage(
            analyticsQuery.error,
          )}
          onRetry={() =>
            void analyticsQuery.refetch()
          }
          isRetrying={
            analyticsQuery.isFetching
          }
        />
      )}

      {/* Analytics content */}

      {analytics &&
        !analyticsQuery.isError && (
          <div
            aria-busy={
              analyticsQuery.isFetching
            }
            className="min-w-0 space-y-5"
          >

            {analyticsQuery.isPlaceholderData && (
              <p
                role="status"
                className="rounded-xl bg-warning-soft p-3 text-xs font-semibold text-warning"
              >

                Updating analytics...

              </p>
            )}

            {/* Summary metrics */}

            <div className="grid min-w-0 grid-cols-2 gap-3">

              <MetricCard
                label="Total participants"
                value={formatNumber(
                  analytics.summary
                    .totalParticipants,
                )}
                description="All session members"
                icon={<Users size={23} />}
                variant="pear"
              />

              <MetricCard
                label="Total responses"
                value={formatNumber(
                  analytics.summary
                    .totalResponses,
                )}
                description="Processed responses"
                icon={
                  <MessageSquare size={23} />
                }
                variant="clay"
              />

              <MetricCard
                label="Participation"
                value={formatPercentage(
                  analytics.summary
                    .overallParticipationRate,
                )}
                description="Eligible response opportunities"
                icon={
                  <Activity size={23} />
                }
              />

              <MetricCard
                label="Average response"
                value={formatResponseTime(
                  analytics.responseTime
                    .averageMs,
                )}
                description="Time after poll opened"
                icon={<Clock3 size={23} />}
              />

              <MetricCard
                label="Active participants"
                value={formatNumber(
                  analytics.summary
                    .activeParticipants,
                )}
                icon={<Users size={23} />}
              />

              <MetricCard
                label="Inactive participants"
                value={formatNumber(
                  analytics.summary
                    .inactiveParticipants,
                )}
                icon={<Users size={23} />}
              />

            </div>

            {/* Participation summary */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <h3 className="font-display text-xl font-bold text-forest">

                Audience engagement

              </h3>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                <p className="text-sm font-semibold text-muted">

                  Overall participation

                </p>

                <p className="font-display text-2xl font-bold text-forest">

                  {formatPercentage(
                    analytics.summary
                      .overallParticipationRate,
                  )}

                </p>

              </div>

              <div className="mt-3">

                <ProgressBar
                  value={
                    analytics.summary
                      .overallParticipationRate
                  }
                />

              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted">

                {formatNumber(
                  analytics.summary
                    .totalResponses,
                )}

                {' '}responses across{' '}

                {formatNumber(
                  analytics.summary
                    .eligibleResponseOpportunities,
                )}

                {' '}eligible response opportunities.

              </p>

            </div>

            {/* Participation bar chart */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <h3 className="font-display text-xl font-bold text-forest">

                Participation by question

              </h3>

              <p className="mt-2 text-xs text-muted">

                Question page {analytics.meta.page}

              </p>

              {participationData.length > 0 ? (
                <div className="mt-5 h-64 w-full min-w-0">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={0}
                  >

                    <BarChart
                      data={participationData}
                      margin={{
                        top: 10,
                        right: 5,
                        bottom: 5,
                        left: -20,
                      }}
                    >

                      <CartesianGrid
                        strokeDasharray="3 4"
                        vertical={false}
                        stroke="#DCE0D5"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize: 11,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(value) =>
                          `${value}%`
                        }
                        tick={{
                          fontSize: 10,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border:
                            '1px solid #DCE0D5',
                          fontSize: 12,
                        }}
                      />

                      <Bar
                        name="Participation (%)"
                        dataKey="participation"
                        fill="#19251F"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                        isAnimationActive={false}
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>
              ) : (
                <p className="py-10 text-center text-sm text-muted">

                  No question data available.

                </p>
              )}

            </div>

            {/* Poll type distribution */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <h3 className="font-display text-xl font-bold text-forest">

                Poll distribution

              </h3>

              {hasDistribution ? (
                <div className="relative mt-4 h-56 w-full min-w-0">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={0}
                  >

                    <PieChart>

                      <Pie
                        data={distributionData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius="52%"
                        outerRadius="80%"
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={false}
                      >

                        {distributionData.map(
                          (item, index) => (
                            <Cell
                              key={item.name}
                              fill={
                                CHART_COLORS[
                                  index %
                                  CHART_COLORS.length
                                ]
                              }
                            />
                          ),
                        )}

                      </Pie>

                      <Tooltip />

                    </PieChart>

                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                    <p className="font-display text-3xl font-bold text-forest">

                      {analytics.summary.totalPolls}

                    </p>

                    <p className="text-xs text-muted">

                      Questions

                    </p>

                  </div>

                </div>
              ) : (
                <p className="py-10 text-center text-sm text-muted">

                  No polls match these filters.

                </p>
              )}

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">

                {distributionData.map(
                  (item, index) => (
                    <div
                      key={item.name}
                      className="flex min-w-0 items-center gap-2 rounded-xl bg-canvas p-3"
                    >

                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CHART_COLORS[index],
                        }}
                      />

                      <span className="min-w-0 flex-1 break-words text-xs font-semibold text-forest">

                        {item.name}

                      </span>

                      <span className="font-bold text-forest">

                        {item.value}

                      </span>

                    </div>
                  ),
                )}

              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">

                {[
                  {
                    label: 'Draft',
                    value:
                      analytics
                        .pollStatusDistribution
                        .draft,
                  },
                  {
                    label: 'Open',
                    value:
                      analytics
                        .pollStatusDistribution
                        .open,
                  },
                  {
                    label: 'Closed',
                    value:
                      analytics
                        .pollStatusDistribution
                        .closed,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="min-w-0 rounded-xl bg-canvas p-3 text-center"
                  >

                    <p className="break-all font-display text-xl font-bold text-forest">

                      {item.value}

                    </p>

                    <p className="mt-1 text-xs text-muted">

                      {item.label}

                    </p>

                  </div>
                ))}

              </div>

            </div>

            {/* Response time statistics */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <div className="flex items-center gap-2">

                <Clock3
                  size={20}
                  className="shrink-0 text-forest"
                />

                <h3 className="font-display text-xl font-bold text-forest">

                  Response speed

                </h3>

              </div>

              <div className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">

                {[
                  {
                    label: 'Fastest',
                    value:
                      analytics.responseTime
                        .minimumMs,
                  },
                  {
                    label: 'Average',
                    value:
                      analytics.responseTime
                        .averageMs,
                  },
                  {
                    label: 'Slowest',
                    value:
                      analytics.responseTime
                        .maximumMs,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="min-w-0 rounded-2xl bg-canvas p-4"
                  >

                    <p className="text-xs font-semibold text-muted">

                      {item.label}

                    </p>

                    <p className="mt-2 break-all font-display text-xl font-bold text-forest">

                      {formatResponseTime(
                        item.value,
                      )}

                    </p>

                  </div>
                ))}

              </div>

            </div>

            {/* Quiz performance */}

            <div className="min-w-0 rounded-[2rem] bg-forest p-5 text-white sm:p-7">

              <div className="flex items-center gap-2">

                <Target
                  size={22}
                  className="shrink-0 text-pear"
                />

                <h3 className="font-display text-xl font-bold">

                  Quiz performance

                </h3>

              </div>

              {analytics.quiz.totalQuizPolls > 0 ? (
                <>

                  <p className="mt-5 font-display text-4xl font-bold text-pear">

                    {analytics.quiz.totalQuizResponses > 0
                      ? formatPercentage(
                          analytics.quiz.accuracyRate,
                        )
                      : '—'}

                  </p>

                  <p className="mt-2 text-sm text-white/70">

                    Overall quiz accuracy

                  </p>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/15">

                    <div
                      className="h-full rounded-full bg-pear"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            analytics.quiz.accuracyRate,
                          ),
                        )}%`,
                      }}
                    />

                  </div>

                  <div className="mt-6 grid min-w-0 grid-cols-2 gap-3">

                    {[
                      {
                        label: 'Quiz questions',
                        value:
                          analytics.quiz
                            .totalQuizPolls,
                      },
                      {
                        label: 'Quiz responses',
                        value:
                          analytics.quiz
                            .totalQuizResponses,
                      },
                      {
                        label: 'Correct answers',
                        value:
                          analytics.quiz
                            .correctResponses,
                      },
                      {
                        label: 'Incorrect answers',
                        value:
                          analytics.quiz
                            .incorrectResponses,
                      },
                      {
                        label: 'Max score per participant',
                        value:
                          analytics.quiz
                            .maximumPossibleScore,
                      },
                      {
                        label: 'Total awarded points',
                        value:
                          analytics.quiz
                            .totalAwardedScore,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="min-w-0 rounded-2xl bg-white/10 p-3 sm:p-4"
                      >

                        <p className="break-all font-display text-2xl font-bold">

                          {formatNumber(
                            item.value,
                          )}

                        </p>

                        <p className="mt-1 break-words text-xs text-white/70">

                          {item.label}

                        </p>

                      </div>
                    ))}

                  </div>

                </>
              ) : (
                <p className="mt-5 text-sm leading-relaxed text-white/70">

                  No eligible quiz questions
                  match the selected filters.

                </p>
              )}

            </div>

            {/* Top scorers */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <div className="flex items-center gap-2">

                <Trophy
                  size={22}
                  className="shrink-0 text-forest"
                />

                <h3 className="font-display text-xl font-bold text-forest">

                  Top scorers

                </h3>

              </div>

              {analytics.topScorers.length === 0 ? (
                <p className="mt-5 text-sm text-muted">

                  No eligible quiz rankings yet.

                </p>
              ) : (
                <div className="mt-4 divide-y divide-line">

                  {analytics.topScorers.map(
                    (participant) => (
                      <div
                        key={
                          participant.participantId
                        }
                        className="flex min-w-0 items-center gap-3 py-4"
                      >

                        <div
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-display font-bold text-forest ${
                            participant.rank === 1
                              ? 'bg-pear'
                              : 'bg-canvas'
                          }`}
                        >

                          {participant.rank}

                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="break-words text-sm font-bold text-forest">

                            {participant.participantName}

                          </p>

                          <p className="mt-1 text-xs text-muted">

                            {participant.correctAnswers}

                            {' '}correct answers

                          </p>

                        </div>

                        <p className="max-w-[35%] break-all text-right font-display text-lg font-bold text-forest">

                          {participant.totalScore}

                          <span className="ml-1 text-xs font-normal text-muted">

                            pts

                          </span>

                        </p>

                      </div>
                    ),
                  )}

                </div>
              )}

            </div>

            {/* Individual question summaries */}

            <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

              <h3 className="font-display text-xl font-bold text-forest">

                Question performance

              </h3>

              <p className="mt-2 text-xs text-muted">

                {analytics.meta.total}{' '}
                matching questions

              </p>

              {analytics.polls.length === 0 ? (
                <div className="mt-4">

                  <EmptyState
                    icon={
                      <BarChart3 size={28} />
                    }
                    title="No matching questions"
                    description="Try changing or resetting your analytics filters."
                  />

                </div>
              ) : (
                <div className="mt-5 space-y-3">

                  {analytics.polls.map((poll) => (
                    <article
                      key={poll.pollId}
                      className="min-w-0 rounded-2xl border border-line bg-canvas p-4"
                    >

                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <p className="text-xs font-bold text-muted">

                          Question {poll.position}

                        </p>

                        <StatusBadge
                          status={poll.status}
                        />

                      </div>

                      <h4 className="mt-3 break-words text-sm font-bold leading-relaxed text-forest">

                        {poll.question}

                      </h4>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                        <p className="text-xs text-muted">

                          {poll.totalResponses}/
                          {poll.totalParticipants}

                          {' '}responses

                        </p>

                        <p className="font-bold text-forest">

                          {formatPercentage(
                            poll.participationRate,
                          )}

                        </p>

                      </div>

                      <div className="mt-2">

                        <ProgressBar
                          value={
                            poll.participationRate
                          }
                        />

                      </div>

                      <div className="mt-4 grid min-w-0 grid-cols-2 gap-3">

                        <div className="min-w-0">

                          <p className="text-xs text-muted">

                            Unanswered

                          </p>

                          <p className="mt-1 break-all text-sm font-bold text-forest">

                            {poll.unansweredParticipants}

                          </p>

                        </div>

                        <div className="min-w-0">

                          <p className="text-xs text-muted">

                            Avg. response

                          </p>

                          <p className="mt-1 break-all text-sm font-bold text-forest">

                            {formatResponseTime(
                              poll.averageResponseTimeMs,
                            )}

                          </p>

                        </div>

                        {poll.isQuiz && (
                          <div className="min-w-0">

                            <p className="text-xs text-muted">

                              Quiz accuracy

                            </p>

                            <p className="mt-1 text-sm font-bold text-forest">

                              {formatPercentage(
                                poll.quizAccuracyRate,
                              )}

                            </p>

                          </div>
                        )}

                      </div>

                    </article>
                  ))}

                </div>
              )}

              {analytics.meta.totalPages > 1 && (
                <div className="mt-5">

                  <Pagination
                    page={analytics.meta.page}
                    totalPages={
                      analytics.meta.totalPages
                    }
                    total={analytics.meta.total}
                    limit={analytics.meta.limit}
                    disabled={
                      analyticsQuery.isFetching ||
                      analyticsQuery.isPlaceholderData ||
                      isExporting
                    }
                    onPageChange={setPage}
                  />

                </div>
              )}

            </div>

          </div>
        )}

    </section>
  );
}