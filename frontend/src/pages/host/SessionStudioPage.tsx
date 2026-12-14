import {
  useRef,
  useState,
} from 'react';

import {
  ArrowLeft,
  CalendarDays,
  Copy,
  KeyRound,
  Play,
  Square,
  Trash2,
  Clock3,
  FilePenLine,
} from 'lucide-react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';

import { toast } from 'sonner';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/common/ErrorState';

import {
  useSession,
  useStartSession,
  useEndSession,
  useDeleteSession,
} from '../../features/sessions/session.hooks';

import {
  PollManager,
} from '../../features/polls/components/PollManager';

import {
  formatDateTime,
} from '../../utils/format-date';

type SessionAction =
  | 'start'
  | 'end'
  | 'delete';

export function SessionStudioPage() {
  const navigate = useNavigate();

  const { sessionId = '' } =
    useParams();

  const sessionQuery = useSession(
    sessionId,
  );

  const startSession =
    useStartSession();

  const endSession =
    useEndSession();

  const deleteSession =
    useDeleteSession();

  const actionLock = useRef(false);

  const [pendingAction, setPendingAction] =
    useState<SessionAction | null>(null);

  const session = sessionQuery.data;

  const isBusy =
    pendingAction !== null ||
    startSession.isPending ||
    endSession.isPending ||
    deleteSession.isPending;

  const handleCopyCode = async () => {
    if (!session) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        session.joinCode,
      );

      toast.success('Join code copied.');
    } catch {
      toast.error(
        'Unable to copy the join code.',
      );
    }
  };

  const handleAction = async (
    action: SessionAction,
  ) => {
    if (
      !session ||
      isBusy ||
      actionLock.current
    ) {
      return;
    }

    const messages = {
      start:
        'Start this session? Participants will be able to join using the session code.',

      end:
        'End this session? All open polls will close and new answers will no longer be accepted.',

      delete:
        'Delete this draft session? This action cannot be undone.',
    };

    if (!window.confirm(messages[action])) {
      return;
    }

    actionLock.current = true;

    setPendingAction(action);

    try {
      if (action === 'start') {
        await startSession.mutateAsync(
          session.id,
        );
      }

      if (action === 'end') {
        await endSession.mutateAsync(
          session.id,
        );
      }

      if (action === 'delete') {
        await deleteSession.mutateAsync(
          session.id,
        );

        navigate('/host/dashboard', {
          replace: true,
        });
      }
    } catch {
      // Mutation hooks display API errors.
    } finally {
      actionLock.current = false;

      setPendingAction(null);
    }
  };

  return (
    <DashboardLayout>

      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">

        <Link
          to="/host/dashboard"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted hover:text-forest"
        >

          <ArrowLeft size={18} />

          Back to dashboard

        </Link>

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

        {sessionQuery.isError && (
          <ErrorState
            title="Unable to open session"
            message="We couldn't load this session. Please try again."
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

              <section className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8 lg:p-10">

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full border border-pear/20"
                />

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                  <p className="text-xs font-bold uppercase tracking-widest text-pear">
                    Session studio
                  </p>

                  <StatusBadge
                    status={session.status}
                  />

                </div>

                <h1 className="break-words font-display text-[clamp(1.75rem,4vw,3.5rem)] font-bold leading-tight tracking-tight">
                  {session.title}
                </h1>

                {session.description && (
                  <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words text-sm leading-relaxed text-white/70 sm:text-base">
                    {session.description}
                  </p>
                )}

                {/* Session actions */}

                <div className="mt-7 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap">

                  {session.status === 'DRAFT' && (
                    <>

                      <Button
                        type="button"
                        variant="accent"
                        disabled={isBusy}
                        isLoading={
                          pendingAction === 'start'
                        }
                        leftIcon={
                          <Play size={18} />
                        }
                        onClick={() =>
                          void handleAction(
                            'start',
                          )
                        }
                      >
                        Start session
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isBusy}
                        leftIcon={
                          <FilePenLine size={18} />
                        }
                        onClick={() =>
                          navigate(
                            `/host/sessions/${session.id}/edit`,
                          )
                        }
                      >
                        Edit session
                      </Button>

                      <Button
                        type="button"
                        variant="danger"
                        disabled={isBusy}
                        isLoading={
                          pendingAction === 'delete'
                        }
                        leftIcon={
                          <Trash2 size={18} />
                        }
                        onClick={() =>
                          void handleAction(
                            'delete',
                          )
                        }
                      >
                        Delete draft
                      </Button>

                    </>
                  )}

                  {session.status === 'LIVE' && (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={isBusy}
                      isLoading={
                        pendingAction === 'end'
                      }
                      leftIcon={
                        <Square size={18} />
                      }
                      onClick={() =>
                        void handleAction(
                          'end',
                        )
                      }
                    >
                      End session
                    </Button>
                  )}

                  {session.status === 'ENDED' && (
                    <p className="text-sm font-medium text-pear">
                      This session has ended.
                    </p>
                  )}

                </div>

              </section>

              {/* Session information */}

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                <article className="min-w-0 rounded-3xl bg-white p-5">

                  <CalendarDays
                    size={24}
                    className="mb-4 text-muted"
                  />

                  <p className="text-xs text-muted">
                    Scheduled for
                  </p>

                  <p className="mt-2 break-words font-bold text-forest">

                    {formatDateTime(
                      session.scheduledAt,
                    )}

                  </p>

                </article>

                <article className="min-w-0 rounded-3xl bg-white p-5">

                  <Clock3
                    size={24}
                    className="mb-4 text-muted"
                  />

                  <p className="text-xs text-muted">
                    Created on
                  </p>

                  <p className="mt-2 break-words font-bold text-forest">

                    {formatDateTime(
                      session.createdAt,
                    )}

                  </p>

                </article>

                <article className="min-w-0 rounded-3xl bg-clay p-5">

                  <KeyRound
                    size={24}
                    className="mb-4 text-forest"
                  />

                  <p className="text-xs font-medium text-forest">
                    Participant join code
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">

                    <p className="min-w-0 break-all font-display text-2xl font-bold tracking-widest text-forest">
                      {session.joinCode}
                    </p>

                    <button
                      type="button"
                      aria-label="Copy join code"
                      onClick={() =>
                        void handleCopyCode()
                      }
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white"
                    >

                      <Copy size={18} />

                    </button>

                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-forest/80">

                    {session.status === 'LIVE'
                      ? 'Share this code with your audience.'
                      : session.status === 'DRAFT'
                        ? 'Participants can join once you start the session.'
                        : 'This session is no longer accepting participants.'}

                  </p>

                </article>

              </div>

              {/* Functional Poll Manager */}

              <PollManager
                key={`${session.id}:${session.status}`}
                sessionId={session.id}
                sessionStatus={
                  session.status
                }
              />

            </>
          )}

      </div>

    </DashboardLayout>
  );
}