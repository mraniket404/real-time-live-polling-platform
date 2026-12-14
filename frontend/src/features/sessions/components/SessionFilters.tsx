import {
  Search,
  X,
} from 'lucide-react';

import type {
  SessionStatus,
} from '../../../types/session.types';

export type SessionFilterStatus =
  SessionStatus | 'ALL';

interface SessionFiltersProps {
  search: string;
  status: SessionFilterStatus;
  onSearchChange: (value: string) => void;
  onStatusChange: (
    value: SessionFilterStatus,
  ) => void;
}

const filters: {
  label: string;
  value: SessionFilterStatus;
}[] = [
  {
    label: 'All',
    value: 'ALL',
  },
  {
    label: 'Draft',
    value: 'DRAFT',
  },
  {
    label: 'Live',
    value: 'LIVE',
  },
  {
    label: 'Ended',
    value: 'ENDED',
  },
];

export function SessionFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: SessionFiltersProps) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">

      {/* Search */}

      <div className="relative w-full min-w-0 xl:max-w-sm">

        <Search
          size={19}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
          aria-label="Search sessions"
          placeholder="Search sessions..."
          className="min-h-13 w-full min-w-0 rounded-2xl border border-line bg-white py-3 pl-12 pr-12 text-sm text-forest outline-none transition-all focus:border-forest focus:ring-4 focus:ring-pear/30"
        />

        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onSearchChange('')}
            className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:bg-soft"
          >
            <X size={18} />
          </button>
        )}

      </div>

      {/* Status filters */}

      <div
        role="group"
        aria-label="Filter sessions by status"
        className="grid w-full min-w-0 grid-cols-4 gap-1 rounded-2xl bg-soft p-1 sm:flex sm:w-auto"
      >

        {filters.map((filter) => {
          const isActive =
            status === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={isActive}
              onClick={() =>
                onStatusChange(filter.value)
              }
              className={`
                min-h-11 min-w-0 rounded-xl
                px-1 text-xs font-bold
                transition-colors sm:px-5
                sm:text-sm
                ${
                  isActive
                    ? 'bg-forest text-white'
                    : 'text-muted hover:bg-white/60'
                }
              `}
            >
              {filter.label}
            </button>
          );
        })}

      </div>

    </div>
  );
}