import { cn } from '../../utils/cn';
type Status =
  | 'DRAFT'
  | 'LIVE'
  | 'ENDED'
  | 'OPEN'
  | 'CLOSED'
  | 'QUEUED'
  | 'PUBLISHED'
  | 'PROCESSED'
  | 'FAILED';
interface StatusBadgeProps {
  status: Status;
  className?: string;
}
const styles: Record<Status, string> = {
  DRAFT: 'bg-soft text-muted',
  LIVE: 'bg-pear text-forest',
  ENDED: 'bg-clay text-forest',
  OPEN: 'bg-pear text-forest',
  CLOSED: 'bg-clay text-forest',
  QUEUED: 'bg-warning-soft text-warning',
  PUBLISHED: 'bg-info-soft text-info',
  PROCESSED: 'bg-success-soft text-success',
  FAILED: 'bg-danger-soft text-danger',
};
export function StatusBadge({
  status,
  className,
}: StatusBadgeProps) {
  const isLive = status === 'LIVE' || status === 'OPEN';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2',
        'rounded-full px-3 py-1.5',
        'text-xs font-bold',
        styles[status],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-1.5 rounded-full bg-current',
          isLive && 'animate-live-pulse',
        )}
      />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
