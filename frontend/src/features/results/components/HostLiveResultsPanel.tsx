import { useState } from 'react';

import {
  BarChart3,
  Radio,
  ChevronDown,
  Trophy,
  Activity,
  LayoutDashboard,
  ListChecks,
} from 'lucide-react';

import { PollResultsCard } from './PollResultsCard';

import {
  LeaderboardCard,
} from '../../leaderboard/components/LeaderboardCard';

import {
  SessionAnalyticsCard,
} from '../../analytics/components/SessionAnalyticsCard';

import {
  PollAnalyticsCard,
} from '../../analytics/components/PollAnalyticsCard';

import {
  ConnectionStatus,
} from '../../../components/common/ConnectionStatus';

import {
  ErrorState,
} from '../../../components/common/ErrorState';

import {
  Spinner,
} from '../../../components/ui/Spinner';

import {
  useSessionRealtime,
} from '../../../hooks/use-session-realtime';

interface LiveResultPoll {
  id: string;
  question: string;
  status: 'DRAFT' | 'OPEN' | 'CLOSED';
  isQuiz: boolean;
}

interface HostLiveResultsPanelProps {
  sessionId: string;
  isLive: boolean;
  polls: LiveResultPoll[];
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  isRetrying?: boolean;
}

type ResultsView =
  | 'results'
  | 'leaderboard'
  | 'analytics';

type AnalyticsView =
  | 'session'
  | 'poll';

const MAIN_TABS = [
  {
    value: 'results',
    label: 'Results',
    icon: BarChart3,
  },
  {
    value: 'leaderboard',
    label: 'Leaderboard',
    icon: Trophy,
  },
  {
    value: 'analytics',
    label: 'Analytics',
    icon: Activity,
  },
] as const;

const ANALYTICS_TABS = [
  {
    value: 'session',
    label: 'Session overview',
    icon: LayoutDashboard,
  },
  {
    value: 'poll',
    label: 'Question insights',
    icon: ListChecks,
  },
] as const;

export function HostLiveResultsPanel({
  sessionId,
  isLive,
  polls,
  isLoading = false,
  hasError = false,
  onRetry,
  isRetrying = false,
}: HostLiveResultsPanelProps) {
  const [
    selectedPollId,
    setSelectedPollId,
  ] = useState('');

  const [
    activeView,
    setActiveView,
  ] = useState<ResultsView>('results');

  const [
    analyticsView,
    setAnalyticsView,
  ] = useState<AnalyticsView>('session');

  // One WebSocket connection for
  // Results, Leaderboard and Analytics.

  const realtime = useSessionRealtime(
    sessionId,
    isLive,
  );

  // Only opened and closed questions
  // are available for detailed results.

  const availablePolls = polls.filter(
    (poll) =>
      poll.status === 'OPEN' ||
      poll.status === 'CLOSED',
  );

  const selectedPoll =
    availablePolls.find(
      (poll) =>
        poll.id === selectedPollId,
    ) ??
    availablePolls.find(
      (poll) =>
        poll.status === 'OPEN',
    ) ??
    availablePolls[0];

  const requiresPollSelection =
    activeView === 'results' ||
    (
      activeView === 'analytics' &&
      analyticsView === 'poll'
    );

  const canDisplaySelectedPoll =
    !isLoading &&
    !hasError &&
    Boolean(selectedPoll);

  return (
    <section
      aria-label="Session results and analytics center"
      className="w-full min-w-0 space-y-4"
    >

      {/* Results center header */}

      <div className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-7">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 -z-10 size-48 rounded-full border border-pear/20"
        />

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

          <div className="flex min-w-0 items-center gap-2">

            <BarChart3
              size={20}
              className="shrink-0 text-pear"
            />

            <span className="text-xs font-bold uppercase tracking-widest text-pear">

              Results center

            </span>

          </div>

          {isLive ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-pear px-3 py-2 text-xs font-bold text-forest">

              <Radio
                size={14}
                className="shrink-0"
              />

              Live session

            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-3 py-2 text-xs font-bold text-white">

              Session results

            </span>
          )}

        </div>

        <h2 className="mt-5 break-words font-display text-2xl font-bold leading-tight sm:text-3xl">

          See every voice count.

        </h2>

        <p className="mt-3 text-sm leading-relaxed text-white/70">

          {isLive
            ? 'Explore live responses, quiz rankings and audience engagement as they happen.'
            : 'Explore responses, quiz rankings and detailed audience engagement insights.'}

        </p>

      </div>

      {/* WebSocket connection status */}

      {isLive && (
        <ConnectionStatus
          state={realtime.connectionState}
          error={realtime.connectionError}
          onReconnect={realtime.reconnect}
        />
      )}

      {/* Main workspace navigation */}

      <div
        role="group"
        aria-label="Results workspace view"
        className="grid min-w-0 grid-cols-3 gap-1 rounded-2xl border border-line bg-white p-1.5"
      >

        {MAIN_TABS.map((tab) => {
          const Icon = tab.icon;

          const isActive =
            activeView === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isActive}
              onClick={() =>
                setActiveView(tab.value)
              }
              className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-3 text-[10px] font-bold transition-colors sm:text-xs ${
                isActive
                  ? 'bg-forest text-white'
                  : 'text-muted hover:bg-canvas'
              }`}
            >

              <Icon
                size={20}
                className="shrink-0"
              />

              <span className="w-full min-w-0 break-words text-center">

                {tab.label}

              </span>

            </button>
          );
        })}

      </div>

      {/* Analytics sub-navigation */}

      {activeView === 'analytics' && (
        <div
          role="group"
          aria-label="Analytics view"
          className="grid min-w-0 grid-cols-2 gap-2"
        >

          {ANALYTICS_TABS.map((tab) => {
            const Icon = tab.icon;

            const isActive =
              analyticsView === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setAnalyticsView(tab.value)
                }
                className={`flex min-h-24 min-w-0 flex-col items-start justify-center gap-3 rounded-2xl border p-3 text-left transition-colors sm:p-4 ${
                  isActive
                    ? 'border-forest bg-pear text-forest'
                    : 'border-line bg-white text-muted hover:bg-canvas'
                }`}
              >

                <Icon
                  size={22}
                  className="shrink-0"
                />

                <span className="break-words text-xs font-bold sm:text-sm">

                  {tab.label}

                </span>

              </button>
            );
          })}

        </div>
      )}

      {/* Shared question selector */}

      {requiresPollSelection && (
        <div className="min-w-0 space-y-4">

          {/* Loading */}

          {isLoading && (
            <div
              role="status"
              className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-3xl border border-line bg-white p-5"
            >

              <Spinner size="lg" />

              <p className="text-sm text-muted">

                Loading questions...

              </p>

            </div>
          )}

          {/* Error */}

          {!isLoading && hasError && (
            <ErrorState
              title="Unable to load questions"
              message="The question list could not be retrieved. Please try again."
              onRetry={onRetry}
              isRetrying={isRetrying}
            />
          )}

          {/* Empty state */}

          {!isLoading &&
            !hasError &&
            availablePolls.length === 0 && (
              <div className="min-w-0 rounded-[2rem] border border-line bg-white p-6 text-center sm:p-10">

                <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-pear text-forest">

                  {activeView === 'analytics' ? (
                    <Activity size={30} />
                  ) : (
                    <BarChart3 size={30} />
                  )}

                </div>

                <h3 className="font-display text-xl font-bold text-forest">

                  {activeView === 'analytics'
                    ? 'No question analytics yet'
                    : 'No results available yet'}

                </h3>

                <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">

                  {isLive
                    ? 'Open a question to collect responses, or change the question page to view other polls.'
                    : 'There are no opened or completed questions on this page.'}

                </p>

              </div>
            )}

          {/* Poll selection */}

          {!isLoading &&
            !hasError &&
            availablePolls.length > 0 && (
              <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-5">

                <label
                  htmlFor="live-results-poll"
                  className="mb-3 block text-sm font-bold text-forest"
                >

                  Select a question

                </label>

                <div className="relative min-w-0">

                  <select
                    id="live-results-poll"
                    value={selectedPoll?.id ?? ''}
                    onChange={(event) =>
                      setSelectedPollId(
                        event.target.value,
                      )
                    }
                    className="min-h-12 w-full min-w-0 appearance-none rounded-xl border border-line bg-canvas px-4 py-3 pr-10 text-base font-semibold text-forest outline-none focus:border-forest focus:ring-2 focus:ring-pear"
                  >

                    {availablePolls.map((poll) => (
                      <option
                        key={poll.id}
                        value={poll.id}
                      >

                        {poll.status === 'OPEN'
                          ? '[Live]'
                          : '[Closed]'}

                        {' '}

                        {poll.question}

                        {poll.isQuiz
                          ? ' · Quiz'
                          : ''}

                      </option>
                    ))}

                  </select>

                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                  />

                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted">

                  {availablePolls.length}{' '}

                  {availablePolls.length === 1
                    ? 'question available'
                    : 'questions available'}

                  {' '}on this page.

                </p>

              </div>
            )}

        </div>
      )}

      {/* Live poll results */}

      {activeView === 'results' &&
        canDisplaySelectedPoll &&
        selectedPoll && (
          <PollResultsCard
            key={selectedPoll.id}
            pollId={selectedPoll.id}
          />
        )}

      {/* Session leaderboard */}

      {activeView === 'leaderboard' && (
        <div className="min-w-0">

          <LeaderboardCard
            key={sessionId}
            sessionId={sessionId}
          />

        </div>
      )}

      {/* Session-level analytics */}

      {activeView === 'analytics' &&
        analyticsView === 'session' && (
          <div className="min-w-0">

            <SessionAnalyticsCard
              key={sessionId}
              sessionId={sessionId}
            />

          </div>
        )}

      {/* Individual poll analytics */}

      {activeView === 'analytics' &&
        analyticsView === 'poll' &&
        canDisplaySelectedPoll &&
        selectedPoll && (
          <div className="min-w-0">

            <PollAnalyticsCard
              key={selectedPoll.id}
              pollId={selectedPoll.id}
            />

          </div>
        )}

    </section>
  );
}