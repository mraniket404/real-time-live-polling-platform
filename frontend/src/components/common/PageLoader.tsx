import { Spinner } from '../ui/Spinner';
import { BrandLogo } from './BrandLogo';
interface PageLoaderProps {
  message?: string;
}
export function PageLoader({
  message = 'Preparing your workspace...',
}: PageLoaderProps) {
  return (
    <main
      role="status"
      className="flex min-h-screen items-center justify-center bg-canvas p-6"
    >
      <div className="flex flex-col items-center gap-6">
        <BrandLogo />
        <div className="flex size-20 items-center justify-center rounded-full bg-pear">
          <Spinner size="lg" className="text-forest" />
        </div>
        <p className="text-sm font-medium text-muted">
          {message}
        </p>
      </div>
    </main>
  );
}
