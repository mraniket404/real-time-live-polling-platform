import {
  Layers,
  Radio,
  FilePenLine,
  CircleCheck,
} from 'lucide-react';

import { useSessions } from '../session.hooks';

export function SessionStats() {
  const draftQuery = useSessions({
    page: 1,
    limit: 1,
    status: 'DRAFT',
  });

  const liveQuery = useSessions({
    page: 1,
    limit: 1,
    status: 'LIVE',
  });

  const endedQuery = useSessions({
    page: 1,
    limit: 1,
    status: 'ENDED',
  });

  const draftCount = draftQuery.isError
    ? undefined
    : draftQuery.data?.meta.total;

  const liveCount = liveQuery.isError
    ? undefined
    : liveQuery.data?.meta.total;

  const endedCount = endedQuery.isError
    ? undefined
    : endedQuery.data?.meta.total;

  const totalCount =
    draftCount !== undefined &&
    liveCount !== undefined &&
    endedCount !== undefined
      ? draftCount + liveCount + endedCount
      : undefined;

  const stats = [
    {
      label: 'Total sessions',
      value: totalCount,
      icon: Layers,
      background: 'bg-white',
    },
    {
      label: 'Live now',
      value: liveCount,
      icon: Radio,
      background: 'bg-pear',
    },
    {
      label: 'Drafts',
      value: draftCount,
      icon: FilePenLine,
      background: 'bg-white',
    },
    {
      label: 'Completed',
      value: endedCount,
      icon: CircleCheck,
      background: 'bg-clay',
    },
  ];

  const isError =
    draftQuery.isError ||
    liveQuery.isError ||
    endedQuery.isError;

  return (
    <section
      aria-label="Session statistics"
      className="space-y-3"
    >
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.label}
              className={`
                min-w-0 rounded-3xl
                p-3 sm:p-5 lg:p-6
                ${stat.background}
              `}
            >

              <div className="mb-4 flex size-10 items-center justify-center rounded-2xl bg-forest/5 text-forest sm:size-12">

                <Icon
                  size={22}
                  aria-hidden="true"
                />

              </div>

              <p className="break-words font-display text-3xl font-bold tracking-tight text-forest sm:text-4xl">

                {stat.value === undefined
                  ? '—'
                  : stat.value.toLocaleString('en-IN')}

              </p>

              <p className="mt-1 text-xs font-semibold leading-relaxed text-muted sm:text-sm">
                {stat.label}
              </p>

            </article>
          );
        })}

      </div>

      {isError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3">

          <p className="text-xs text-muted">
            Some session statistics are unavailable.
          </p>

          <button
            type="button"
            className="min-h-11 text-sm font-bold text-forest"
            onClick={() => {
              if (draftQuery.isError) {
                void draftQuery.refetch();
              }

              if (liveQuery.isError) {
                void liveQuery.refetch();
              }

              if (endedQuery.isError) {
                void endedQuery.refetch();
              }
            }}
          >
            Try again
          </button>

        </div>
      )}

    </section>
  );
}