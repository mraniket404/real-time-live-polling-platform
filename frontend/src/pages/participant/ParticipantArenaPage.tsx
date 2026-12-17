import { useState } from 'react';

import {
  ArrowLeft,
  Radio,
  Clock3,
  Flag,
  RefreshCw,
  Vote,
  BarChart3,
  Trophy,
  Lock,
  ChevronDown,
} from 'lucide-react';

import {
  Link,
  useParams,
} from 'react-router-dom';

import {
  DashboardLayout,
} from '../../components/layout/DashboardLayout';

import {
  Button,
} from '../../components/ui/Button';

import {
  Spinner,
} from '../../components/ui/Spinner';

import {
  ErrorState,
} from '../../components/common/ErrorState';

import {
  StatusBadge,
} from '../../components/ui/StatusBadge';

import {
  ConnectionStatus,
} from '../../components/common/ConnectionStatus';

import {
  useAuth,
} from '../../hooks/use-auth';

import {
  useSessionRealtime,
} from '../../hooks/use-session-realtime';

import {
  useParticipantSession,
} from '../../features/participant/participant.hooks';

import {
  ParticipantQuestion,
} from '../../features/participant/components/ParticipantQuestion';

import {
  PollResultsCard,
} from '../../features/results/components/PollResultsCard';

import {
  LeaderboardCard,
} from '../../features/leaderboard/components/LeaderboardCard';

type ArenaView =
  | 'vote'
  | 'results'
  | 'leaderboard';

const ARENA_TABS = [
  {
    value: 'vote',
    label: 'Vote',
    icon: Vote,
  },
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
] as const;

export function ParticipantArenaPage() {
  const { sessionId = '' } =
    useParams();

  const { user } = useAuth();

  const [activeView, setActiveView] =
    useState<ArenaView>('vote');

  const [
    selectedPollId,
    setSelectedPollId,
  ] = useState('');

  const sessionQuery =
    useParticipantSession(sessionId);

  const state =
    sessionQuery.data;

  const session =
    state?.session;

  const isLive =
    session?.status === 'LIVE';

  const isEnded =
    session?.status === 'ENDED';

  // Single WebSocket connection for
  // voting, results and leaderboard.

  const realtime =
    useSessionRealtime(
      sessionId,
      isLive,
    );

  const activePolls =
    state?.activePolls.filter(
      (poll) => poll.status === 'OPEN',
    ) ?? [];

  const closedPolls =
    state?.closedPolls ?? [];

  // Open quiz results must not be
  // visible to participants.

  const lockedQuizCount =
    activePolls.filter(
      (poll) => poll.isQuiz,
    ).length;

  const availableResultPolls = [
    ...activePolls.filter(
      (poll) => !poll.isQuiz,
    ),
    ...closedPolls,
  ].sort(
    (first, second) =>
      first.position - second.position ||
      first.id.localeCompare(second.id),
  );

  const selectedPoll =
    availableResultPolls.find(
      (poll) =>
        poll.id === selectedPollId,
    ) ??
    availableResultPolls.find(
      (poll) =>
        poll.status === 'OPEN',
    ) ??
    availableResultPolls[0];

  // When the session ends, automatically
  // show results instead of voting.

  const currentView: ArenaView =
    isEnded && activeView === 'vote'
      ? 'results'
      : activeView;

  return (
    <DashboardLayout>

      <div className="mx-auto w-full min-w-0 max-w-4xl space-y-6">

        {/* Back navigation */}

        <Link
          to="/participant/dashboard"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted hover:text-forest"
        >
          <ArrowLeft size={18} />

          Back to dashboard
        </Link>

        {/* Loading */}

        {sessionQuery.isPending && (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-4"
          >
            <Spinner size="lg" />

            <p className="text-sm text-muted">
              Loading your session...
            </p>
          </div>
        )}

        {/* Error */}

        {sessionQuery.isError && (
          <ErrorState
            title="Unable to open session"
            message="We couldn't load your session. Make sure you have joined it."
            onRetry={() =>
              void sessionQuery.refetch()
            }
            isRetrying={
              sessionQuery.isFetching
            }
          />
        )}

        {sessionQuery.isSuccess &&
          session && (
            <>

              {/* Session header */}

              <section className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8">

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full border border-pear/15"
                />

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                  <div className="flex items-center gap-2">

                    <Radio
                      size={20}
                      className="text-pear"
                    />

                    <span className="text-xs font-bold uppercase tracking-widest text-pear">
                      Participant arena
                    </span>

                  </div>

                  <StatusBadge
                    status={session.status}
                  />

                </div>

                <h1 className="break-words font-display text-[clamp(1.75rem,4vw,3rem)] font-bold leading-tight">

                  {session.title}

                </h1>

                {session.description && (
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-white/70">

                    {session.description}

                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">

                  <span className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold">

                    Joined successfully

                  </span>

                  {isLive && (
                    <span className="rounded-full bg-pear px-3 py-2 text-xs font-bold text-forest">

                      {activePolls.length}{' '}
                      open{' '}
                      {activePolls.length === 1
                        ? 'question'
                        : 'questions'}

                    </span>
                  )}

                  {closedPolls.length > 0 && (
                    <span className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold">

                      {closedPolls.length}{' '}
                      completed

                    </span>
                  )}

                </div>

              </section>

              {/* Real-time connection */}

              {isLive && (
                <ConnectionStatus
                  state={
                    realtime.connectionState
                  }
                  error={
                    realtime.connectionError
                  }
                  onReconnect={
                    realtime.reconnect
                  }
                />
              )}

              {/* Manual refresh fallback */}

              {isLive &&
                !realtime.isConnected && (
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

                    <p className="text-xs leading-relaxed text-muted">

                      Live updates are temporarily
                      unavailable.

                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={
                        sessionQuery.isFetching
                      }
                      leftIcon={
                        <RefreshCw size={16} />
                      }
                      onClick={() =>
                        void sessionQuery.refetch()
                      }
                    >

                      Refresh questions

                    </Button>

                  </div>
                )}

              {/* Session ended message */}

              {isEnded && (
                <section className="min-w-0 rounded-[2rem] bg-pear p-6 text-center text-forest sm:p-8">

                  <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-white/60">

                    <Flag size={30} />

                  </div>

                  <h2 className="font-display text-2xl font-bold sm:text-3xl">

                    That's a wrap!

                  </h2>

                  <p className="mt-3 text-sm leading-relaxed">

                    Thank you for participating.
                    Explore your session results
                    and final quiz rankings.

                  </p>

                </section>
              )}

              {/* Arena navigation */}

              {(isLive || isEnded) && (
                <div
                  role="group"
                  aria-label="Participant arena view"
                  className={`grid min-w-0 gap-2 rounded-3xl border border-line bg-white p-2 ${
                    isEnded
                      ? 'grid-cols-2'
                      : 'grid-cols-3'
                  }`}
                >

                  {ARENA_TABS.filter(
                    (tab) =>
                      !isEnded ||
                      tab.value !== 'vote',
                  ).map((tab) => {
                    const Icon = tab.icon;

                    const isActive =
                      currentView === tab.value;

                    return (
                      <button
                        key={tab.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() =>
                          setActiveView(tab.value)
                        }
                        className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl px-1 py-3 transition-colors ${
                          isActive
                            ? 'bg-forest text-white'
                            : 'text-muted hover:bg-canvas'
                        }`}
                      >

                        <Icon
                          size={22}
                          className={`shrink-0 ${
                            isActive
                              ? 'text-pear'
                              : ''
                          }`}
                        />

                        <span className="w-full min-w-0 break-words text-center text-[10px] font-bold sm:text-sm">

                          {tab.label}

                        </span>

                      </button>
                    );
                  })}

                </div>
              )}

              {/* Voting workspace */}

              {/*
                Keep active voting components
                mounted while switching tabs.

                This preserves unsent selections
                and pending submission state.
              */}

              {isLive && (
                <div
                  hidden={currentView !== 'vote'}
                  className="min-w-0 space-y-4"
                >

                  {/* Waiting for questions */}

                  {activePolls.length === 0 && (
                    <section className="min-w-0 rounded-[2rem] bg-white p-6 text-center sm:p-12">

                      <div className="relative mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl bg-pear text-forest">

                        {realtime.isConnected && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 rounded-3xl bg-pear/40 motion-safe:animate-ping"
                          />
                        )}

                        <Clock3
                          size={36}
                          className="relative"
                        />

                      </div>

                      <h2 className="font-display text-3xl font-bold text-forest">

                        You're in!

                      </h2>

                      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">

                        Waiting for your host
                        to open a question.
                        Stay on this page.

                      </p>

                      <p className="mt-5 text-xs font-medium text-muted">

                        {realtime.isConnected
                          ? 'New questions will appear automatically.'
                          : 'Refresh questions while the connection is unavailable.'}

                      </p>

                    </section>
                  )}

                  {/* Active voting */}

                  {activePolls.length > 0 && (
                    <section className="min-w-0 space-y-4">

                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

                        <h2 className="font-display text-xl font-bold text-forest">

                          Open questions

                        </h2>

                        <span className="rounded-full bg-soft px-3 py-2 text-xs font-bold text-forest">

                          {activePolls.length}{' '}
                          available

                        </span>

                      </div>

                      {activePolls.map((poll) => (
                        <ParticipantQuestion
                          key={`${user?.id}:${poll.id}`}
                          poll={poll}
                        />
                      ))}

                    </section>
                  )}

                </div>
              )}

              {/* Results workspace */}

              {(isLive || isEnded) &&
                currentView === 'results' && (
                  <section
                    aria-label="Participant results"
                    className="min-w-0 space-y-4"
                  >

                    {/* Quiz result restriction */}

                    {lockedQuizCount > 0 && (
                      <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-white p-4">

                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-forest">

                          <Lock size={20} />

                        </div>

                        <div className="min-w-0">

                          <p className="text-sm font-bold text-forest">

                            Quiz results are locked

                          </p>

                          <p className="mt-1 text-xs leading-relaxed text-muted">

                            Active quiz results
                            become available after
                            the host closes the question.

                          </p>

                        </div>

                      </div>
                    )}

                    {/* No results */}

                    {availableResultPolls.length === 0 && (
                      <div className="min-w-0 rounded-[2rem] border border-line bg-white p-6 text-center sm:p-10">

                        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-pear text-forest">

                          <BarChart3 size={30} />

                        </div>

                        <h3 className="font-display text-xl font-bold text-forest">

                          No results yet

                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-muted">

                          Results will appear when
                          a normal poll opens or
                          a quiz is completed.

                        </p>

                      </div>
                    )}

                    {/* Question selector */}

                    {availableResultPolls.length > 0 && (
                      <div className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-5">

                        <label
                          htmlFor="participant-result-poll"
                          className="mb-3 block text-sm font-bold text-forest"
                        >

                          Select a question

                        </label>

                        <div className="relative min-w-0">

                          <select
                            id="participant-result-poll"
                            value={
                              selectedPoll?.id ?? ''
                            }
                            onChange={(event) =>
                              setSelectedPollId(
                                event.target.value,
                              )
                            }
                            className="min-h-12 w-full min-w-0 appearance-none rounded-xl border border-line bg-canvas px-4 py-3 pr-10 text-base font-semibold text-forest outline-none focus:border-forest focus:ring-2 focus:ring-pear"
                          >

                            {availableResultPolls.map(
                              (poll) => (
                                <option
                                  key={poll.id}
                                  value={poll.id}
                                >

                                  {poll.status === 'OPEN'
                                    ? '[Live]'
                                    : '[Completed]'}

                                  {' '}

                                  {poll.question}

                                  {poll.isQuiz
                                    ? ' · Quiz'
                                    : ''}

                                </option>
                              ),
                            )}

                          </select>

                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                          />

                        </div>

                        <p className="mt-3 text-xs text-muted">

                          {availableResultPolls.length}{' '}
                          available{' '}
                          {availableResultPolls.length === 1
                            ? 'question'
                            : 'questions'}

                        </p>

                      </div>
                    )}

                    {/* Reusable results card */}

                    {selectedPoll && (
                      <PollResultsCard
                        key={selectedPoll.id}
                        pollId={selectedPoll.id}
                      />
                    )}

                  </section>
                )}

              {/* Leaderboard workspace */}

              {(isLive || isEnded) &&
                currentView === 'leaderboard' && (
                  <section
                    aria-label="Participant leaderboard"
                    className="min-w-0 space-y-4"
                  >

                    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-white p-4">

                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pear text-forest">

                        <Trophy size={20} />

                      </div>

                      <div className="min-w-0">

                        <p className="text-sm font-bold text-forest">

                          {isEnded
                            ? 'Session rankings'
                            : 'Live quiz rankings'}

                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-muted">

                          Rankings include completed
                          quiz questions only.

                        </p>

                      </div>

                    </div>

                    <LeaderboardCard
                      key={sessionId}
                      sessionId={sessionId}
                    />

                  </section>
                )}

              {/* Return after session ends */}

              {isEnded && (
                <Link
                  to="/participant/dashboard"
                  className="flex min-h-12 w-full items-center justify-center rounded-full bg-forest px-6 py-3 text-center text-sm font-bold text-white"
                >

                  Return to dashboard

                </Link>
              )}

              {/* Draft fallback */}

              {session.status === 'DRAFT' && (
                <section className="rounded-3xl bg-white p-6 text-center">

                  <h2 className="font-display text-xl font-bold text-forest">

                    Session has not started

                  </h2>

                  <p className="mt-3 text-sm text-muted">

                    This session is not accepting
                    participants yet.

                  </p>

                  <Link
                    to="/participant/dashboard"
                    className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-bold text-white"
                  >

                    Return to dashboard

                  </Link>

                </section>
              )}

            </>
          )}

      </div>

    </DashboardLayout>
  );
}