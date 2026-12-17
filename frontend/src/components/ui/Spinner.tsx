import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
const sizes = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-10',
};
export function Spinner({
  size = 'md',
  className,
}: SpinnerProps) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn(
        'animate-spin motion-reduce:animate-none',
        sizes[size],
        className,
      )}
    />
  );
}
