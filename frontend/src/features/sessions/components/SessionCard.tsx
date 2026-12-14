
import {
  CalendarDays,
  Copy,
  Clock3,
  Radio,
  Presentation,
  ArrowUpRight,
} from 'lucide-react';

import { Link } from 'react-router-dom';

import { toast } from 'sonner';

import type {
  Session,
} from '../../../types/session.types';

import { StatusBadge } from '../../../components/ui/StatusBadge';

import {
  formatDateTime,
} from '../../../utils/format-date';

interface SessionCardProps {
  session: Session;
}

export function SessionCard({
  session,
}: SessionCardProps) {
  const isLive =
    session.status === 'LIVE';

  const isEnded =
    session.status === 'ENDED';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(
        session.joinCode,
      );

      toast.success('Join code copied.');
    } catch {
      toast.error(
        'Unable to copy. Please copy the code manually.',
      );
    }
  };

  return (
    <article
      className={`
        flex h-full min-w-0 flex-col
        rounded-[1.75rem] border p-4
        transition-shadow duration-200
        hover:shadow-soft sm:p-6
        ${
          isLive
            ? 'border-pear bg-white'
            : 'border-line bg-white'
        }
      `}
    >

      {/* Card header */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">

        <div
          className={`
            flex size-12 shrink-0
            items-center justify-center
            rounded-2xl
            ${
              isLive
                ? 'bg-pear text-forest'
                : isEnded
                  ? 'bg-clay text-forest'
                  : 'bg-soft text-forest'
            }
          `}
        >

          {isLive ? (
            <Radio
              size={23}
              aria-hidden="true"
            />
          ) : (
            <Presentation
              size={23}
              aria-hidden="true"
            />
          )}

        </div>

        <StatusBadge
          status={session.status}
        />

      </div>

      {/* Session information */}

      <div className="mt-5 min-w-0 flex-1">

        <h3 className="break-words font-display text-xl font-bold leading-tight tracking-tight text-forest sm:text-2xl">

          {session.title}

        </h3>

        {session.description && (
          <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-muted">

            {session.description}

          </p>
        )}

        <div className="mt-5 space-y-3">

          {/* Schedule information */}

          <div className="flex min-w-0 items-start gap-2 text-sm text-muted">

            <CalendarDays
              size={17}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />

            <div className="min-w-0">

              <p className="text-xs">

                {isLive
                  ? 'Started'
                  : isEnded
                    ? 'Ended'
                    : 'Scheduled'}

              </p>

              <p className="break-words font-semibold text-forest">

                {formatDateTime(
                  isLive
                    ? session.startedAt
                    : isEnded
                      ? session.endedAt
                      : session.scheduledAt,
                )}

              </p>

            </div>

          </div>

          {/* Created date */}

          <div className="flex min-w-0 items-start gap-2 text-sm text-muted">

            <Clock3
              size={17}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />

            <div className="min-w-0">

              <p className="text-xs">
                Created
              </p>

              <p className="break-words font-semibold text-forest">

                {formatDateTime(
                  session.createdAt,
                )}

              </p>

            </div>

          </div>

        </div>

      </div>

      {/* Live session join code */}

      {isLive && (
        <div className="mt-5 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-canvas p-3">

          <div className="min-w-0">

            <p className="text-xs text-muted">
              Participant join code
            </p>

            <p className="break-all font-display text-xl font-bold tracking-widest text-forest">

              {session.joinCode}

            </p>

          </div>

          <button
            type="button"
            onClick={() =>
              void handleCopyCode()
            }
            aria-label="Copy session join code"
            title="Copy join code"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white transition-colors hover:bg-forest-light"
          >

            <Copy
              size={18}
              aria-hidden="true"
            />

          </button>

        </div>
      )}

      {/* Session studio navigation */}

      <div className="mt-5 border-t border-line pt-4">

        <Link
          to={`/host/sessions/${session.id}`}
          aria-label={`${
            session.status === 'DRAFT'
              ? 'Open studio for'
              : session.status === 'LIVE'
                ? 'Manage live session'
                : 'View session'
          } ${session.title}`}
          className={`
            flex min-h-12 w-full min-w-0
            items-center justify-center
            gap-2 rounded-full px-4 py-3
            text-center text-sm font-bold
            transition-colors duration-200
            ${
              isLive
                ? 'bg-pear text-forest hover:bg-pear-hover'
                : 'bg-forest text-white hover:bg-forest-light'
            }
          `}
        >

          <span className="min-w-0 break-words">

            {session.status === 'DRAFT'
              ? 'Open studio'
              : session.status === 'LIVE'
                ? 'Manage live session'
                : 'View session'}

          </span>

          <ArrowUpRight
            size={18}
            className="shrink-0"
            aria-hidden="true"
          />

        </Link>

      </div>

    </article>
  );
}
