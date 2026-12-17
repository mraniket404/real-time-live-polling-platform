import {
  CircleDot,
  ListChecks,
  Star,
  TextCursorInput,
  FilePenLine,
  Trash2,
  Play,
  Square,
  Trophy,
  CheckCircle2,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { StatusBadge } from '../../../components/ui/StatusBadge';

import {
  POLL_TYPE_LABELS,
  isChoicePoll,
} from '../../../types/poll.types';

import type {
  Poll,
} from '../../../types/poll.types';

import type {
  SessionStatus,
} from '../../../types/session.types';

interface PollCardProps {
  poll: Poll;
  sessionStatus: SessionStatus;
  disabled?: boolean;
  pendingAction?: 'open' | 'close' | 'delete';
  onEdit: () => void;
  onDelete: () => void;
  onOpen: () => void;
  onClose: () => void;
}

const icons = {
  SINGLE_CHOICE: CircleDot,
  MULTIPLE_CHOICE: ListChecks,
  RATING: Star,
  SHORT_TEXT: TextCursorInput,
};

export function PollCard({
  poll,
  sessionStatus,
  disabled = false,
  pendingAction,
  onEdit,
  onDelete,
  onOpen,
  onClose,
}: PollCardProps) {
  const Icon = icons[poll.type];

  const isDraft =
    poll.status === 'DRAFT';

  const isOpen =
    poll.status === 'OPEN';

  const canEdit =
    isDraft &&
    sessionStatus !== 'ENDED';

  const canOpen =
    isDraft &&
    sessionStatus === 'LIVE';

  const canClose =
    isOpen &&
    sessionStatus === 'LIVE';

  return (
    <article
      className={`
        min-w-0 rounded-[1.75rem]
        border bg-white p-4 sm:p-6
        ${
          isOpen
            ? 'border-pear'
            : 'border-line'
        }
      `}
    >

      {/* Poll header */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div
            className={`
              flex size-12 shrink-0
              items-center justify-center
              rounded-2xl text-forest
              ${
                isOpen
                  ? 'bg-pear'
                  : 'bg-soft'
              }
            `}
          >
            <Icon size={24} />
          </div>

          <div className="min-w-0">

            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Question {poll.position}
            </p>

            <p className="mt-1 break-words text-xs font-semibold text-forest">
              {POLL_TYPE_LABELS[poll.type]}
            </p>

          </div>

        </div>

        <StatusBadge status={poll.status} />

      </div>

      <h3 className="mt-5 break-words font-display text-xl font-bold leading-tight text-forest sm:text-2xl">
        {poll.question}
      </h3>

      {poll.isQuiz && (
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-full bg-clay/50 px-3 py-2 text-xs font-bold text-forest">

          <Trophy size={15} />

          Quiz · {poll.points} points

        </div>
      )}

      {/* Choice answers */}

      {isChoicePoll(poll.type) && (
        <div className="mt-5 space-y-2">

          {poll.options.map(
            (option, index) => (
              <div
                key={option.id}
                className={`
                  flex min-w-0 items-center
                  gap-3 rounded-xl p-3
                  ${
                    poll.isQuiz &&
                    option.isCorrect
                      ? 'bg-success-soft'
                      : 'bg-canvas'
                  }
                `}
              >

                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold text-forest">

                  {String.fromCharCode(
                    65 + index,
                  )}

                </span>

                <span className="min-w-0 flex-1 break-words text-sm font-medium text-forest">
                  {option.text}
                </span>

                {poll.isQuiz &&
                  option.isCorrect && (
                    <CheckCircle2
                      size={18}
                      className="shrink-0 text-success"
                      aria-label="Correct answer"
                    />
                  )}

              </div>
            ),
          )}

        </div>
      )}

      {poll.type === 'RATING' && (
        <div className="mt-5 flex items-center gap-2 rounded-xl bg-canvas p-4 text-sm font-bold text-forest">

          <Star
            size={20}
            className="shrink-0"
          />

          Rating scale: {poll.ratingMin}
          {' – '}
          {poll.ratingMax}

        </div>
      )}

      {poll.type === 'SHORT_TEXT' && (
        <div className="mt-5 rounded-xl bg-canvas p-4 text-sm text-muted">
          Written feedback
        </div>
      )}

      {/* Poll actions */}

      {(canEdit || canClose) && (
        <div className="mt-5 flex min-w-0 flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:flex-wrap">

          {canOpen && (
            <Button
              type="button"
              variant="accent"
              disabled={disabled}
              isLoading={
                pendingAction === 'open'
              }
              leftIcon={<Play size={17} />}
              onClick={onOpen}
            >
              Open poll
            </Button>
          )}

          {canClose && (
            <Button
              type="button"
              variant="danger"
              disabled={disabled}
              isLoading={
                pendingAction === 'close'
              }
              leftIcon={<Square size={17} />}
              onClick={onClose}
            >
              Close poll
            </Button>
          )}

          {canEdit && (
            <>

              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                leftIcon={
                  <FilePenLine size={17} />
                }
                onClick={onEdit}
              >
                Edit
              </Button>

              <Button
                type="button"
                variant="danger"
                disabled={disabled}
                isLoading={
                  pendingAction === 'delete'
                }
                leftIcon={<Trash2 size={17} />}
                onClick={onDelete}
              >
                Delete
              </Button>

            </>
          )}

        </div>
      )}

      {isDraft &&
        sessionStatus === 'DRAFT' && (
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Start the session before opening
            this poll.
          </p>
        )}

      {poll.status === 'CLOSED' && (
        <p className="mt-4 text-xs font-semibold text-muted">
          Voting has closed.
        </p>
      )}

    </article>
  );
}