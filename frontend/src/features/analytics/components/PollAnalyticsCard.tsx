import {
  Activity,
  Users,
  Clock3,
  Target,
  MessageSquare,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Download,
  BarChart3,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';

import { toast } from 'sonner';

import {
  usePollAnalytics,
} from '../analytics.hooks';

import {
  Button,
} from '../../../components/ui/Button';

import {
  Spinner,
} from '../../../components/ui/Spinner';

import {
  StatusBadge,
} from '../../../components/ui/StatusBadge';

import {
  ErrorState,
} from '../../../components/common/ErrorState';

import {
  getErrorMessage,
} from '../../../utils/api-error';

import {
  exportCsv,
} from '../../../utils/export-csv';

import type {
  CsvCell,
} from '../../../utils/export-csv';

interface PollAnalyticsCardProps {
  pollId: string;
  enabled?: boolean;
}

interface MetricProps {
  label: string;
  value: string | number;
}

const CHART_COLORS = [
  '#19251F',
  '#A9CD51',
  '#E9BCA0',
  '#8EAE96',
];

function formatTime(
  milliseconds: number | null,
): string {
  if (milliseconds === null) {
    return '—';
  }

  return `${(
    milliseconds / 1000
  ).toFixed(2)}s`;
}

function formatNumber(
  value: number | null,
): string {
  if (value === null) {
    return '—';
  }

  return new Intl.NumberFormat(
    'en-IN',
    {
      maximumFractionDigits: 2,
    },
  ).format(value);
}

function formatPercentage(
  value: number | null,
): string {
  return value === null
    ? '—'
    : `${value.toFixed(1)}%`;
}

function Metric({
  label,
  value,
}: MetricProps) {
  return (
    <div className="min-w-0 rounded-2xl bg-canvas p-3 sm:p-4">

      <p className="break-words text-xs font-semibold text-muted">
        {label}
      </p>

      <p className="mt-2 break-all font-display text-xl font-bold text-forest">
        {value}
      </p>

    </div>
  );
}

function ProgressBar({
  percentage,
  label,
}: {
  percentage: number;
  label: string;
}) {
  const safePercentage = Math.min(
    100,
    Math.max(0, percentage),
  );

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safePercentage}
      className="h-2.5 w-full overflow-hidden rounded-full bg-soft"
    >

      <div
        className="h-full rounded-full bg-forest transition-all duration-300"
        style={{
          width: `${safePercentage}%`,
        }}
      />

    </div>
  );
}

export function PollAnalyticsCard({
  pollId,
  enabled = true,
}: PollAnalyticsCardProps) {
  const analyticsQuery =
    usePollAnalytics(
      pollId,
      enabled,
    );

  if (!enabled || !pollId) {
    return null;
  }

  if (analyticsQuery.isPending) {
    return (
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-3xl bg-white"
      >

        <Spinner size="lg" />

        <p className="text-sm text-muted">

          Loading question analytics...

        </p>

      </div>
    );
  }

  if (analyticsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load question analytics"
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
    );
  }

  const analytics =
    analyticsQuery.data;

  if (!analytics) {
    return null;
  }

  const hasResponses =
    analytics.totalResponses > 0;

  const ratingData =
    analytics.rating?.distribution.map(
      (item) => ({
        rating: String(item.rating),
        count: item.count,
        percentage: item.percentage,
      }),
    ) ?? [];

  // Export the current question analytics.
  // Only aggregate data is included.

  const handleExport = () => {
    try {
      const rows: CsvCell[][] = [
        [
          'Question',
          'Question text',
          analytics.question,
        ],
        [
          'Question',
          'Poll type',
          analytics.type,
        ],
        [
          'Question',
          'Status',
          analytics.status,
        ],
        [
          'Question',
          'Is quiz',
          analytics.isQuiz,
        ],
        [
          'Participation',
          'Eligible participants',
          analytics.totalParticipants,
        ],
        [
          'Participation',
          'Total responses',
          analytics.totalResponses,
        ],
        [
          'Participation',
          'Unanswered participants',
          analytics.unansweredParticipants,
        ],
        [
          'Participation',
          'Participation rate (%)',
          analytics.participationRate,
        ],
        [
          'Response time',
          'Minimum (ms)',
          analytics.responseTime.minimumMs,
        ],
        [
          'Response time',
          'Average (ms)',
          analytics.responseTime.averageMs,
        ],
        [
          'Response time',
          'Maximum (ms)',
          analytics.responseTime.maximumMs,
        ],
      ];

      analytics.options?.forEach(
        (option) => {
          rows.push(
            [
              'Option votes',
              option.text,
              option.votes,
            ],
            [
              'Option percentage (%)',
              option.text,
              option.percentage,
            ],
          );
        },
      );

      if (analytics.rating) {
        rows.push([
          'Rating',
          'Average rating',
          analytics.rating.average,
        ]);

        analytics.rating.distribution.forEach(
          (item) => {
            rows.push(
              [
                'Rating count',
                String(item.rating),
                item.count,
              ],
              [
                'Rating percentage (%)',
                String(item.rating),
                item.percentage,
              ],
            );
          },
        );
      }

      if (analytics.quiz) {
        rows.push(
          [
            'Quiz',
            'Correct responses',
            analytics.quiz.correctResponses,
          ],
          [
            'Quiz',
            'Incorrect responses',
            analytics.quiz.incorrectResponses,
          ],
          [
            'Quiz',
            'Accuracy (%)',
            analytics.quiz.accuracyRate,
          ],
          [
            'Quiz',
            'Maximum possible points',
            analytics.quiz.maximumPoints,
          ],
          [
            'Quiz',
            'Average score',
            analytics.quiz.averageScore,
          ],
          [
            'Quiz',
            'Minimum score',
            analytics.quiz.minimumScore,
          ],
          [
            'Quiz',
            'Maximum score',
            analytics.quiz.maximumScore,
          ],
          [
            'Quiz',
            'Total awarded score',
            analytics.quiz.totalScore,
          ],
        );
      }

      if (analytics.shortText) {
        rows.push(
          [
            'Short text',
            'Total answers',
            analytics.shortText.totalAnswers,
          ],
          [
            'Short text',
            'Minimum length',
            analytics.shortText.minimumLength,
          ],
          [
            'Short text',
            'Average length',
            analytics.shortText.averageLength,
          ],
          [
            'Short text',
            'Maximum length',
            analytics.shortText.maximumLength,
          ],
        );
      }

      rows.push([
        'Metadata',
        'Generated at',
        analytics.generatedAt,
      ]);

      exportCsv(
        `livepoll-question-${pollId}.csv`,
        [
          'Category',
          'Metric',
          'Value',
        ],
        rows,
      );

      toast.success(
        'Question analytics exported.',
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error),
      );
    }
  };

  return (
    <section
      aria-label="Individual question analytics"
      className="w-full min-w-0 space-y-4"
    >

      {/* Question header */}

      <div className="min-w-0 rounded-[2rem] bg-forest p-5 text-white sm:p-7">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <BarChart3
              size={20}
              className="shrink-0 text-pear"
            />

            <p className="text-xs font-bold uppercase tracking-widest text-pear">

              Question intelligence

            </p>

          </div>

          <StatusBadge
            status={analytics.status}
          />

        </div>

        <h3 className="mt-5 break-words font-display text-2xl font-bold leading-tight">

          {analytics.question}

        </h3>

        <div className="mt-3 flex flex-wrap gap-2">

          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">

            {analytics.type.replaceAll(
              '_',
              ' ',
            )}

          </span>

          {analytics.isQuiz && (
            <span className="rounded-full bg-pear px-3 py-1.5 text-xs font-bold text-forest">

              Quiz

            </span>
          )}

        </div>

        <div className="mt-5 flex flex-wrap gap-2">

          <Button
            type="button"
            variant="accent"
            size="sm"
            leftIcon={
              <Download size={16} />
            }
            onClick={handleExport}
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
              <RefreshCw size={16} />
            }
            onClick={() =>
              void analyticsQuery.refetch()
            }
          >

            Refresh

          </Button>

        </div>

      </div>

      {/* Participation metrics */}

      <div className="grid min-w-0 grid-cols-2 gap-3">

        <article className="min-w-0 rounded-3xl bg-pear p-4">

          <Users
            size={22}
            className="text-forest"
          />

          <p className="mt-3 text-xs font-semibold text-forest">

            Participants

          </p>

          <p className="mt-2 break-all font-display text-3xl font-bold text-forest">

            {formatNumber(
              analytics.totalParticipants,
            )}

          </p>

        </article>

        <article className="min-w-0 rounded-3xl bg-clay p-4">

          <MessageSquare
            size={22}
            className="text-forest"
          />

          <p className="mt-3 text-xs font-semibold text-forest">

            Responses

          </p>

          <p className="mt-2 break-all font-display text-3xl font-bold text-forest">

            {formatNumber(
              analytics.totalResponses,
            )}

          </p>

        </article>

        <Metric
          label="Unanswered"
          value={formatNumber(
            analytics.unansweredParticipants,
          )}
        />

        <Metric
          label="Participation rate"
          value={formatPercentage(
            analytics.participationRate,
          )}
        />

      </div>

      {/* Participation progress */}

      <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

        <div className="flex items-center gap-2">

          <Activity
            size={20}
            className="shrink-0 text-forest"
          />

          <h4 className="font-display text-lg font-bold text-forest">

            Audience participation

          </h4>

        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">

          <p className="text-xs text-muted">

            {analytics.totalResponses}/
            {analytics.totalParticipants}

            {' '}responses

          </p>

          <p className="font-display text-xl font-bold text-forest">

            {formatPercentage(
              analytics.participationRate,
            )}

          </p>

        </div>

        <div className="mt-3">

          <ProgressBar
            percentage={
              analytics.participationRate
            }
            label="Question participation"
          />

        </div>

      </div>

      {!hasResponses && (
        <div
          role="status"
          className="rounded-2xl border border-line bg-white p-4 text-sm leading-relaxed text-muted"
        >

          No responses have been processed
          for this question yet.

        </div>
      )}

      {/* Choice question analytics */}

      {analytics.options &&
        analytics.options.length > 0 && (
          <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

            <h4 className="font-display text-lg font-bold text-forest">

              Option distribution

            </h4>

            <div className="mt-5 space-y-5">

              {analytics.options.map(
                (option) => (
                  <div
                    key={option.optionId}
                    className="min-w-0 space-y-2"
                  >

                    <div className="flex min-w-0 items-start justify-between gap-3">

                      <p className="min-w-0 flex-1 break-words text-sm font-bold text-forest">

                        {option.text}

                      </p>

                      <p className="shrink-0 text-sm font-bold text-forest">

                        {formatPercentage(
                          option.percentage,
                        )}

                      </p>

                    </div>

                    <ProgressBar
                      percentage={
                        option.percentage
                      }
                      label={`${option.text} vote percentage`}
                    />

                    <p className="text-xs text-muted">

                      {option.votes}{' '}

                      {option.votes === 1
                        ? 'vote'
                        : 'votes'}

                    </p>

                  </div>
                ),
              )}

            </div>

            {analytics.type ===
              'MULTIPLE_CHOICE' && (
                <p className="mt-5 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-muted">

                  Participants may select
                  multiple options, so the
                  combined percentages can
                  exceed 100%.

                </p>
              )}

          </div>
        )}

      {/* Rating analytics */}

      {analytics.rating && (
        <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

          <h4 className="font-display text-lg font-bold text-forest">

            Rating distribution

          </h4>

          <div className="mt-4 rounded-2xl bg-pear p-4">

            <p className="text-xs font-semibold text-forest">

              Average rating

            </p>

            <p className="mt-2 font-display text-4xl font-bold text-forest">

              {formatNumber(
                analytics.rating.average,
              )}

              <span className="text-lg font-medium">

                /{analytics.rating.max}

              </span>

            </p>

            <p className="mt-2 text-xs text-forest/70">

              Rating scale:{' '}

              {analytics.rating.min}

              {' '}to{' '}

              {analytics.rating.max}

            </p>

          </div>

          <div className="mt-5 h-56 w-full min-w-0">

            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
            >

              <BarChart
                data={ratingData}
                margin={{
                  top: 10,
                  right: 5,
                  bottom: 5,
                  left: -20,
                }}
              >

                <CartesianGrid
                  stroke="#DCE0D5"
                  strokeDasharray="3 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="rating"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Bar
                  dataKey="count"
                  name="Responses"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={false}
                >

                  {ratingData.map(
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

          <div className="mt-4 space-y-2">

            {analytics.rating.distribution.map(
              (item) => (
                <div
                  key={item.rating}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas p-3 text-xs"
                >

                  <span className="font-bold text-forest">

                    Rating {item.rating}

                  </span>

                  <span className="text-muted">

                    {item.count} responses

                  </span>

                  <span className="font-bold text-forest">

                    {formatPercentage(
                      item.percentage,
                    )}

                  </span>

                </div>
              ),
            )}

          </div>

        </div>
      )}

      {/* Response time statistics */}

      <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

        <div className="flex items-center gap-2">

          <Clock3
            size={20}
            className="shrink-0 text-forest"
          />

          <h4 className="font-display text-lg font-bold text-forest">

            Response time

          </h4>

        </div>

        <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">

          <Metric
            label="Fastest"
            value={formatTime(
              analytics.responseTime
                .minimumMs,
            )}
          />

          <Metric
            label="Average"
            value={formatTime(
              analytics.responseTime
                .averageMs,
            )}
          />

          <Metric
            label="Slowest"
            value={formatTime(
              analytics.responseTime
                .maximumMs,
            )}
          />

        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">

          Response time is measured from
          question opening to answer submission.

        </p>

      </div>

      {/* Quiz performance */}

      {analytics.quiz && (
        <div className="min-w-0 rounded-[2rem] bg-forest p-5 text-white sm:p-7">

          <div className="flex items-center gap-2">

            <Target
              size={22}
              className="shrink-0 text-pear"
            />

            <h4 className="font-display text-xl font-bold">

              Quiz performance

            </h4>

          </div>

          <p className="mt-5 font-display text-4xl font-bold text-pear">

            {hasResponses
              ? formatPercentage(
                  analytics.quiz.accuracyRate,
                )
              : '—'}

          </p>

          <p className="mt-2 text-xs text-white/70">

            Answer accuracy

          </p>

          <div className="mt-5 grid min-w-0 grid-cols-2 gap-3">

            <div className="min-w-0 rounded-2xl bg-white/10 p-4">

              <CheckCircle2
                size={22}
                className="text-pear"
              />

              <p className="mt-3 break-all font-display text-2xl font-bold">

                {analytics.quiz.correctResponses}

              </p>

              <p className="mt-1 text-xs text-white/70">

                Correct answers

              </p>

            </div>

            <div className="min-w-0 rounded-2xl bg-white/10 p-4">

              <XCircle
                size={22}
                className="text-clay"
              />

              <p className="mt-3 break-all font-display text-2xl font-bold">

                {analytics.quiz.incorrectResponses}

              </p>

              <p className="mt-1 text-xs text-white/70">

                Incorrect answers

              </p>

            </div>

            {[
              {
                label: 'Maximum possible points',
                value:
                  analytics.quiz.maximumPoints,
              },
              {
                label: 'Average score',
                value:
                  analytics.quiz.averageScore,
              },
              {
                label: 'Minimum score',
                value:
                  analytics.quiz.minimumScore,
              },
              {
                label: 'Highest score',
                value:
                  analytics.quiz.maximumScore,
              },
              {
                label: 'Total awarded points',
                value:
                  analytics.quiz.totalScore,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-2xl bg-white/10 p-4"
              >

                <p className="break-all font-display text-xl font-bold">

                  {formatNumber(
                    item.value,
                  )}

                </p>

                <p className="mt-2 break-words text-xs text-white/70">

                  {item.label}

                </p>

              </div>
            ))}

          </div>

        </div>
      )}

      {/* Short text analytics */}

      {analytics.shortText && (
        <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">

          <div className="flex items-center gap-2">

            <MessageSquare
              size={20}
              className="shrink-0 text-forest"
            />

            <h4 className="font-display text-lg font-bold text-forest">

              Text response insights

            </h4>

          </div>

          <div className="mt-4 grid min-w-0 grid-cols-2 gap-3">

            <Metric
              label="Total answers"
              value={formatNumber(
                analytics.shortText
                  .totalAnswers,
              )}
            />

            <Metric
              label="Average characters"
              value={formatNumber(
                analytics.shortText
                  .averageLength,
              )}
            />

            <Metric
              label="Shortest answer"
              value={formatNumber(
                analytics.shortText
                  .minimumLength,
              )}
            />

            <Metric
              label="Longest answer"
              value={formatNumber(
                analytics.shortText
                  .maximumLength,
              )}
            />

          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">

            This view contains aggregate
            text statistics, not individual
            participant answers.

          </p>

        </div>
      )}

      {/* Last update */}

      <p className="px-2 text-right text-xs text-muted">

        Updated{' '}

        {new Date(
          analytics.generatedAt,
        ).toLocaleTimeString()}

      </p>

    </section>
  );
}