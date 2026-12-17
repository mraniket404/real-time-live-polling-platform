import {
  BarChart3,
  Users,
  MessageSquare,
  Star,
  RefreshCw,
  Activity,
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

import {
  Button,
} from '../../../components/ui/Button';

import {
  Spinner,
} from '../../../components/ui/Spinner';

import {
  ErrorState,
} from '../../../components/common/ErrorState';

import {
  StatusBadge,
} from '../../../components/ui/StatusBadge';

import {
  usePollResults,
} from '../results.hooks';

import {
  getErrorMessage,
} from '../../../utils/api-error';

interface PollResultsCardProps {
  pollId: string;
  enabled?: boolean;
}

const CHART_COLORS = [
  '#D4F568',
  '#E9BCA0',
  '#8EAE96',
  '#A8B9D0',
  '#D4C3E5',
  '#F0D68A',
  '#9DC9C5',
  '#C8CEC4',
  '#D9A5B3',
  '#B5C68C',
];

const POLL_LABELS = {
  SINGLE_CHOICE: 'Single Choice',
  MULTIPLE_CHOICE: 'Multiple Choice',
  RATING: 'Rating',
  SHORT_TEXT: 'Short Text',
};

export function PollResultsCard({
  pollId,
  enabled = true,
}: PollResultsCardProps) {
  const resultsQuery =
    usePollResults(
      pollId,
      enabled,
    );

  if (!enabled || !pollId) {
    return null;
  }

  // Loading state

  if (resultsQuery.isPending) {
    return (
      <section
        role="status"
        className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-[2rem] border border-line bg-white p-6"
      >
        <Spinner size="lg" />

        <p className="text-sm text-muted">
          Loading poll results...
        </p>
      </section>
    );
  }

  // Error state

  if (
    resultsQuery.isError &&
    !resultsQuery.data
  ) {
    return (
      <ErrorState
        title="Unable to load results"
        message={getErrorMessage(
          resultsQuery.error,
        )}
        onRetry={() =>
          void resultsQuery.refetch()
        }
        isRetrying={
          resultsQuery.isFetching
        }
      />
    );
  }

  const results =
    resultsQuery.data;

  if (!results) {
    return null;
  }

  const participation =
    Math.min(
      100,
      Math.max(
        0,
        results.participationRate,
      ),
    );

  const isChoice =
    results.type === 'SINGLE_CHOICE' ||
    results.type === 'MULTIPLE_CHOICE';

  const options =
    results.options ?? [];

  const rating =
    results.rating;

  const ratingChartData =
    rating?.distribution.map(
      (item) => ({
        rating: String(item.rating),
        responses: item.count,
        percentage: item.percentage,
      }),
    ) ?? [];

  return (
    <section className="min-w-0 space-y-4">

      {/* Results header */}

      <div className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 -z-10 size-64 rounded-full border border-pear/20"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <BarChart3
              size={20}
              className="shrink-0 text-pear"
            />

            <span className="text-xs font-bold uppercase tracking-widest text-pear">
              Poll results
            </span>

          </div>

          <StatusBadge
            status={results.status}
          />

        </div>

        <h2 className="mt-5 break-words font-display text-2xl font-bold leading-tight sm:text-3xl">

          {results.question}

        </h2>

        <p className="mt-3 text-sm text-white/70">

          {POLL_LABELS[results.type]}

          {results.isQuiz
            ? ' · Quiz'
            : ''}

        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

          <p className="text-xs text-white/60">

            Updated{' '}

            {new Date(
              results.generatedAt,
            ).toLocaleTimeString()}

          </p>

          <Button
            type="button"
            variant="accent"
            size="sm"
            isLoading={
              resultsQuery.isFetching
            }
            leftIcon={
              <RefreshCw size={15} />
            }
            onClick={() =>
              void resultsQuery.refetch()
            }
          >
            Refresh
          </Button>

        </div>

      </div>

      {/* Background refresh error */}

      {resultsQuery.isError && (
        <div
          role="alert"
          className="rounded-xl bg-warning-soft p-3 text-sm text-warning"
        >
          Unable to refresh results.
          Showing the last available data.
        </div>
      )}

      {/* Summary cards */}

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">

        <article className="min-w-0 rounded-3xl bg-pear p-5 text-forest">

          <div className="flex items-center justify-between gap-2">

            <p className="text-sm font-bold">
              Total responses
            </p>

            <Users
              size={22}
              className="shrink-0"
            />

          </div>

          <p className="mt-4 break-words font-display text-4xl font-bold tabular-nums">

            {results.totalResponses.toLocaleString()}

          </p>

          <p className="mt-2 text-xs font-medium">

            Out of{' '}

            {results.totalParticipants.toLocaleString()}

            {' '}eligible participants

          </p>

        </article>

        <article className="min-w-0 rounded-3xl bg-clay p-5 text-forest">

          <div className="flex items-center justify-between gap-2">

            <p className="text-sm font-bold">
              Participation rate
            </p>

            <Activity
              size={22}
              className="shrink-0"
            />

          </div>

          <p className="mt-4 break-words font-display text-4xl font-bold tabular-nums">

            {results.participationRate.toFixed(1)}%

          </p>

          <div
            role="progressbar"
            aria-label="Participation rate"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={participation}
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/50"
          >

            <div
              className="h-full rounded-full bg-forest transition-all duration-500 motion-reduce:transition-none"
              style={{
                width: `${participation}%`,
              }}
            />

          </div>

        </article>

      </div>

      {/* Empty responses */}

      {results.totalResponses === 0 && (
        <div className="rounded-3xl border border-line bg-white p-6 text-center">

          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-canvas text-forest">

            <BarChart3 size={28} />

          </div>

          <h3 className="font-display text-xl font-bold text-forest">
            No responses yet
          </h3>

          <p className="mt-2 text-sm text-muted">

            {results.status === 'OPEN'
              ? 'Results will appear as participants submit answers.'
              : 'No recorded responses are available for this poll.'}

          </p>

        </div>
      )}

      {/* Single and multiple choice results */}

      {isChoice && options.length > 0 && (
        <article className="min-w-0 rounded-[2rem] border border-line bg-white p-4 sm:p-7">

          <h3 className="font-display text-xl font-bold text-forest">
            Vote distribution
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-muted">

            {results.type === 'MULTIPLE_CHOICE'
              ? 'Participants can select multiple options. Percentages may add up to more than 100%.'
              : 'Percentage of respondents selecting each option.'}

          </p>

          <div className="mt-6 space-y-6">

            {options.map((option, index) => {
              const percentage =
                Math.min(
                  100,
                  Math.max(
                    0,
                    option.percentage,
                  ),
                );

              return (
                <div
                  key={option.optionId}
                  className="min-w-0"
                >

                  <div className="mb-2 flex min-w-0 flex-wrap items-start justify-between gap-2">

                    <p className="min-w-0 break-words text-sm font-bold text-forest">

                      {option.text}

                    </p>

                    <p className="text-xs font-semibold tabular-nums text-muted">

                      {option.votes}{' '}

                      {option.votes === 1
                        ? 'vote'
                        : 'votes'}

                      {' · '}

                      {option.percentage.toFixed(1)}%

                    </p>

                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${option.text} vote percentage`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage}
                    className="h-7 overflow-hidden rounded-lg bg-canvas"
                  >

                    <div
                      className="h-full rounded-lg transition-all duration-500 motion-reduce:transition-none"
                      style={{
                        width: `${percentage}%`,

                        backgroundColor:
                          CHART_COLORS[
                            index %
                            CHART_COLORS.length
                          ],
                      }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

        </article>
      )}

      {/* Rating results */}

      {results.type === 'RATING' &&
        rating && (
          <article className="min-w-0 rounded-[2rem] border border-line bg-white p-4 sm:p-7">

            <h3 className="font-display text-xl font-bold text-forest">
              Rating distribution
            </h3>

            <div className="mt-5 rounded-2xl bg-canvas p-5">

              <div className="flex flex-wrap items-center gap-3">

                <Star
                  size={30}
                  className="shrink-0 fill-pear text-forest"
                />

                <p className="font-display text-4xl font-bold tabular-nums text-forest">

                  {rating.average === null
                    ? '—'
                    : rating.average.toFixed(2)}

                </p>

                <span className="text-sm font-bold text-muted">

                  / {rating.max}

                </span>

              </div>

              <p className="mt-2 text-xs text-muted">
                Average rating
              </p>

            </div>

            <div className="mt-6 h-64 w-full min-w-0 sm:h-80">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={ratingChartData}
                  margin={{
                    top: 10,
                    right: 8,
                    bottom: 5,
                    left: 0,
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#DCE0D5"
                  />

                  <XAxis
                    dataKey="rating"
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fontSize: 11,
                      fill: '#59685E',
                    }}
                  />

                  <YAxis
                    width={32}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fontSize: 11,
                      fill: '#59685E',
                    }}
                  />

                  <Tooltip
                    cursor={{
                      fill: '#F2F1E9',
                    }}
                    contentStyle={{
                      borderRadius: 16,
                      border:
                        '1px solid #DCE0D5',
                      fontSize: 12,
                    }}
                  />

                  <Bar
                    dataKey="responses"
                    name="Responses"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={false}
                  >

                    {ratingChartData.map(
                      (item, index) => (
                        <Cell
                          key={item.rating}
                          fill={
                            CHART_COLORS[
                              index %
                              CHART_COLORS.length
                            ]
                          }
                        />
                      ),
                    )}

                  </Bar>

                </BarChart>

              </ResponsiveContainer>

            </div>

            {/* Accessible rating breakdown */}

            <div className="mt-5 space-y-2">

              {rating.distribution.map(
                (item) => (
                  <div
                    key={item.rating}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-xs text-forest"
                  >

                    <span className="font-bold">
                      Rating {item.rating}
                    </span>

                    <span className="tabular-nums">

                      {item.count} responses

                      {' · '}

                      {item.percentage.toFixed(1)}%

                    </span>

                  </div>
                ),
              )}

            </div>

          </article>
        )}

      {/* Short text results */}

      {results.type === 'SHORT_TEXT' && (
        <article className="min-w-0 rounded-[2rem] border border-line bg-white p-5 sm:p-7">

          <div className="flex size-14 items-center justify-center rounded-2xl bg-clay text-forest">

            <MessageSquare size={26} />

          </div>

          <h3 className="mt-5 font-display text-xl font-bold text-forest">
            Written feedback
          </h3>

          <p className="mt-4 font-display text-4xl font-bold tabular-nums text-forest">

            {results.totalResponses.toLocaleString()}

          </p>

          <p className="mt-2 text-sm text-muted">
            Text responses recorded
          </p>

          <p className="mt-5 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-muted">

            Individual written answers are
            not exposed by the aggregate
            results endpoint.

          </p>

        </article>
      )}

    </section>
  );
}