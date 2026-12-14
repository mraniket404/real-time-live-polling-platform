import { AudioLines } from 'lucide-react';
import { cn } from '../../utils/cn';
interface BrandLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}
export function BrandLogo({
  variant = 'light',
  className,
}: BrandLogoProps) {
  const isDark = variant === 'dark';
  return (
    <div
      className={cn(
        'inline-flex items-center gap-3',
        className,
      )}
    >
      <div
        className={cn(
          'flex size-11 items-center',
          'justify-center rounded-2xl',
          isDark
            ? 'bg-pear text-forest'
            : 'bg-forest text-pear',
        )}
      >
        <AudioLines
          size={25}
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </div>
      <span
        className={cn(
          'font-display text-2xl',
          'font-bold tracking-tight',
          isDark ? 'text-white' : 'text-forest',
        )}
      >
        LivePoll
        <span className={isDark ? 'text-pear' : 'text-forest'}>
          .
        </span>
      </span>
    </div>
  );
}
