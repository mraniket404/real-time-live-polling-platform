import {
  useRef,
  useState,
} from 'react';

import {
  Plus,
  ListChecks,
  BarChart3,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import { Pagination } from '../../../components/ui/Pagination';
import { ErrorState } from '../../../components/common/ErrorState';
import { EmptyState } from '../../../components/common/EmptyState';

import type {
  Poll,
} from '../../../types/poll.types';

import type {
  SessionStatus,
} from '../../../types/session.types';

import {
  usePolls,
  useDeletePoll,
  useOpenPoll,
  useClosePoll,
} from '../poll.hooks';

import { PollForm } from './PollForm';
import { PollCard } from './PollCard';

import {
  HostLiveResultsPanel,
} from '../../results/components/HostLiveResultsPanel';

interface PollManagerProps {
  sessionId: string;
  sessionStatus: SessionStatus;
}

type PollAction =
  | 'open'
  | 'close'
  | 'delete';

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; poll: Poll }
  | null;

type MobileView =
  | 'questions'
  | 'results';

const PAGE_SIZE = 10;

export function PollManager({
  sessionId,
  sessionStatus,
}: PollManagerProps) {
  const [page, setPage] =
    useState(1);

  const [formState, setFormState] =
    useState<FormState>(null);

  const [mobileView, setMobileView] =
    useState<MobileView>('questions');

  const [
    pendingAction,
    setPendingAction,
  ] = useState<{
    pollId: string;
    action: PollAction;
  } | null>(null);

  const actionLock = useRef(false);

  // Existing paginated poll query.

  const pollsQuery = usePolls(
    sessionId,
    {
      page,
      limit: PAGE_SIZE,
    },
  );

  // Poll lifecycle mutations.

  const deletePoll =
    useDeletePoll(sessionId);

  const openPoll =
    useOpenPoll(sessionId);

  const closePoll =
    useClosePoll(sessionId);

  const polls =
    pollsQuery.data?.data ?? [];

  const meta =
    pollsQuery.data?.meta;

  const canCreate =
    sessionStatus !== 'ENDED';

  const isLive =
    sessionStatus === 'LIVE';

  const showResults =
    sessionStatus !== 'DRAFT';

  const isBusy =
    pendingAction !== null ||
    formState !== null ||
    pollsQuery.isPlaceholderData;

  // Handle poll lifecycle actions.

  const handleAction = async (
    pollId: string,
    action: PollAction,
  ) => {
    if (
      actionLock.current ||
      isBusy
    ) {
      return;
    }

    const messages = {
      open:
        'Open this poll? Participants will be able to submit answers.',

      close:
        'Close this poll? New answers will no longer be accepted.',

      delete:
        'Delete this draft question? This action cannot be undone.',
    };

    if (!window.confirm(messages[action])) {
      return;
    }

    actionLock.current = true;

    setPendingAction({
      pollId,
      action,
    });

    try {
      if (action === 'open') {
        await openPoll.mutateAsync(
          pollId,
        );
      }

      if (action === 'close') {
        await closePoll.mutateAsync(
          pollId,
        );
      }

      if (action === 'delete') {
        await deletePoll.mutateAsync(
          pollId,
        );

        if (
          polls.length === 1 &&
          page > 1
        ) {
          setPage(page - 1);
        }
      }
    } catch {
      // Mutation hooks display API errors.
    } finally {
      actionLock.current = false;

      setPendingAction(null);
    }
  };

  // Handle successful question creation
  // or update.

  const handleFormSuccess = () => {
    if (formState?.mode === 'create') {
      const nextTotal =
        (meta?.total ?? 0) + 1;

      setPage(
        Math.max(
          1,
          Math.ceil(
            nextTotal / PAGE_SIZE,
          ),
        ),
      );
    }

    setFormState(null);
  };

  return (
    <section
      aria-label="Session question and results workspace"
      className="w-full min-w-0 space-y-5"
    >

      {/* Mobile workspace navigation */}

      {showResults && (
        <div
          role="group"
          aria-label="Session studio view"
          className="grid min-w-0 grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-1.5 xl:hidden"
        >

          <button
            type="button"
            aria-pressed={
              mobileView === 'questions'
            }
            onClick={() =>
              setMobileView('questions')
            }
            className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-colors sm:text-sm ${
              mobileView === 'questions'
                ? 'bg-forest text-white'
                : 'text-muted hover:bg-canvas'
            }`}
          >

            <ListChecks
              size={18}
              className="shrink-0"
            />

            Questions

          </button>

          <button
            type="button"
            aria-pressed={
              mobileView === 'results'
            }
            onClick={() =>
              setMobileView('results')
            }
            className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-bold transition-colors sm:text-sm ${
              mobileView === 'results'
                ? 'bg-forest text-white'
                : 'text-muted hover:bg-canvas'
            }`}
          >

            <BarChart3
              size={18}
              className="shrink-0"
            />

            {isLive
              ? 'Live results'
              : 'Results'}

          </button>

        </div>
      )}

      {/* Main responsive workspace */}

      <div
        className={`grid min-w-0 grid-cols-1 items-start gap-6 ${
          showResults
            ? 'xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]'
            : ''
        }`}
      >

        {/* Questions workspace */}

        <div
          className={`min-w-0 space-y-5 ${
            showResults &&
            mobileView === 'results'
              ? 'hidden xl:block'
              : 'block'
          }`}
        >

          {/* Questions heading */}

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">

            <div className="min-w-0">

              <h2
                id="questions-heading"
                className="font-display text-2xl font-bold tracking-tight text-forest sm:text-3xl"
              >

                Your questions

              </h2>

              <p className="mt-2 text-sm leading-relaxed text-muted">

                Build polls and quizzes for
                your audience.

              </p>

              {meta && (
                <p className="mt-2 text-xs font-semibold text-muted">

                  {meta.total}{' '}

                  {meta.total === 1
                    ? 'question'
                    : 'questions'}

                </p>
              )}

            </div>

            {canCreate && !formState && (
              <Button
                type="button"
                variant="accent"
                disabled={isBusy}
                leftIcon={
                  <Plus size={20} />
                }
                onClick={() =>
                  setFormState({
                    mode: 'create',
                  })
                }
              >

                Add question

              </Button>
            )}

          </div>

          {/* Create or edit question form */}

          {formState && canCreate && (
            <PollForm
              key={
                formState.mode === 'edit'
                  ? formState.poll.id
                  : 'create'
              }
              sessionId={sessionId}
              poll={
                formState.mode === 'edit'
                  ? formState.poll
                  : undefined
              }
              onSuccess={
                handleFormSuccess
              }
              onCancel={() =>
                setFormState(null)
              }
            />
          )}

          {/* Loading state */}

          {pollsQuery.isPending && (
            <div
              role="status"
              className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-3xl bg-white"
            >

              <Spinner size="lg" />

              <p className="text-sm text-muted">

                Loading questions...

              </p>

            </div>
          )}

          {/* Error state */}

          {pollsQuery.isError && (
            <ErrorState
              title="Unable to load questions"
              message="Please try again."
              onRetry={() =>
                void pollsQuery.refetch()
              }
              isRetrying={
                pollsQuery.isFetching
              }
            />
          )}

          {/* Empty state */}

          {pollsQuery.isSuccess &&
            polls.length === 0 &&
            !formState && (
              <EmptyState
                icon={
                  <ListChecks size={30} />
                }
                title="No questions yet"
                description={
                  canCreate
                    ? 'Add your first poll or quiz.'
                    : 'No questions were created in this session.'
                }
                actionLabel={
                  canCreate
                    ? 'Add question'
                    : undefined
                }
                onAction={
                  canCreate
                    ? () =>
                        setFormState({
                          mode: 'create',
                        })
                    : undefined
                }
              />
            )}

          {/* Poll cards */}

          {pollsQuery.isSuccess &&
            polls.length > 0 && (
              <div
                aria-busy={
                  pollsQuery.isFetching
                }
                className={`grid min-w-0 grid-cols-1 gap-4 ${
                  showResults
                    ? 'md:grid-cols-2 xl:grid-cols-1'
                    : 'lg:grid-cols-2'
                }`}
              >

                {polls.map((poll) => (
                  <PollCard
                    key={poll.id}
                    poll={poll}
                    sessionStatus={
                      sessionStatus
                    }
                    disabled={isBusy}
                    pendingAction={
                      pendingAction?.pollId ===
                      poll.id
                        ? pendingAction.action
                        : undefined
                    }
                    onEdit={() =>
                      setFormState({
                        mode: 'edit',
                        poll,
                      })
                    }
                    onDelete={() =>
                      void handleAction(
                        poll.id,
                        'delete',
                      )
                    }
                    onOpen={() =>
                      void handleAction(
                        poll.id,
                        'open',
                      )
                    }
                    onClose={() =>
                      void handleAction(
                        poll.id,
                        'close',
                      )
                    }
                  />
                ))}

              </div>
            )}

          {/* Questions pagination */}

          {meta &&
            meta.totalPages > 1 && (
              <Pagination
                page={meta.page}
                totalPages={
                  meta.totalPages
                }
                total={meta.total}
                limit={meta.limit}
                disabled={
                  isBusy ||
                  pollsQuery.isFetching
                }
                onPageChange={setPage}
              />
            )}

        </div>

        {/* Live results workspace */}

        {showResults && (
          <aside
            aria-label="Results and leaderboard workspace"
            className={`min-w-0 space-y-4 ${
              mobileView === 'questions'
                ? 'hidden xl:block'
                : 'block'
            }`}
          >

            {/* Results question pagination */}

            {meta &&
              meta.totalPages > 1 && (
                <div className="min-w-0 rounded-2xl border border-line bg-white p-4">

                  <p className="text-sm font-bold text-forest">

                    Results from question page{' '}
                    {meta.page}

                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-muted">

                    Change the question page
                    to view results for other
                    questions.

                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        page <= 1 ||
                        isBusy ||
                        pollsQuery.isFetching
                      }
                      onClick={() =>
                        setPage((current) =>
                          Math.max(
                            1,
                            current - 1,
                          ),
                        )
                      }
                    >

                      Previous

                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        page >= meta.totalPages ||
                        isBusy ||
                        pollsQuery.isFetching
                      }
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            meta.totalPages,
                            current + 1,
                          ),
                        )
                      }
                    >

                      Next

                    </Button>

                  </div>

                </div>
              )}

            {/* Results and leaderboard */}

            <HostLiveResultsPanel
              key={sessionId}
              sessionId={sessionId}
              isLive={isLive}
              polls={
                pollsQuery.isSuccess &&
                !pollsQuery.isPlaceholderData
                  ? polls
                  : []
              }
              isLoading={
                pollsQuery.isPending ||
                pollsQuery.isPlaceholderData
              }
              hasError={
                pollsQuery.isError
              }
              onRetry={() =>
                void pollsQuery.refetch()
              }
              isRetrying={
                pollsQuery.isFetching
              }
            />

          </aside>
        )}

      </div>

    </section>
  );
}