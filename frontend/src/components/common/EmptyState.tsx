import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { Button } from '../ui/Button';
interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}
export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <section className="flex flex-col items-center rounded-[2rem] border border-dashed border-line bg-porcelain px-6 py-14 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-[1.75rem] bg-pear text-forest">
        {icon ?? <Inbox size={34} aria-hidden="true" />}
      </div>
      <h2 className="font-display text-2xl font-bold tracking-tight text-forest">
        {title}
      </h2>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </section>
  );
}
