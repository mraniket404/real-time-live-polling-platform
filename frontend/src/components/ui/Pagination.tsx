import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  disabled?: boolean;
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  disabled = false,
  itemLabel = 'sessions',
  onPageChange,
}: PaginationProps) {
  if (total === 0) {
    return null;
  }

  const start = (page - 1) * limit + 1;

  const end = Math.min(
    page * limit,
    total,
  );

  return (
    <nav
      aria-label="Session pagination"
      className="flex min-w-0 flex-col items-center justify-between gap-4 rounded-2xl bg-white p-3 sm:flex-row sm:p-4"
    >

      <p className="text-center text-xs text-muted sm:text-sm">

        Showing{' '}

        <span className="font-bold text-forest">
          {start}–{end}
        </span>

        {' '}of{' '}

        <span className="font-bold text-forest">
          {total}
        </span>

        {' '}{itemLabel}

      </p>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">

          <button
            type="button"
            aria-label="Previous page"
            disabled={disabled || page <= 1}
            onClick={() =>
              onPageChange(page - 1)
            }
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-forest hover:bg-soft disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>

          <span
            aria-live="polite"
            className="px-2 text-center text-xs font-bold text-forest sm:text-sm"
          >
            {page} / {totalPages}
          </span>

          <button
            type="button"
            aria-label="Next page"
            disabled={
              disabled || page >= totalPages
            }
            onClick={() =>
              onPageChange(page + 1)
            }
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white hover:bg-forest-light disabled:opacity-40"
          >
            <ChevronRight size={20} />
          </button>

        </div>
      )}

    </nav>
  );
}