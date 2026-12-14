import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}
export function ErrorState({
  title = 'Something went wrong',
  message = 'Please try again in a moment.',
  onRetry,
  isRetrying = false,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center rounded-[2rem] bg-porcelain px-6 py-12 text-center"
    >
      <div className="mb-5 flex size-16 items-center justify-center rounded-3xl bg-clay text-forest">
        <AlertCircle size={30} aria-hidden="true" />
      </div>
      <h2 className="font-display text-2xl font-bold text-forest">
        {title}
      </h2>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        {message}
      </p>
      {onRetry && (
        <Button
          className="mt-6"
          variant="secondary"
          onClick={onRetry}
          isLoading={isRetrying}
          leftIcon={<RefreshCw size={16} />}
        >
          Try again
        </Button>
      )}
    </section>
  );
}
