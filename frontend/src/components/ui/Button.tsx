import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';
type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'accent'
  | 'ghost'
  | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';
interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-pear text-forest hover:bg-pear-hover',
  secondary: 'bg-forest text-white hover:bg-forest-light',
  outline: 'border border-forest text-forest hover:bg-soft',
  accent: 'bg-clay text-forest hover:brightness-95',
  ghost: 'text-forest hover:bg-soft',
  danger: 'bg-danger text-white hover:brightness-90',
};
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 text-sm',
  md: 'min-h-12 px-6 text-sm',
  lg: 'min-h-14 px-7 text-base',
};
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={cn(
        'inline-flex items-center justify-center',
        'gap-2 rounded-full font-bold',
        'transition-all duration-200',
        'active:scale-[0.98]',
        'disabled:opacity-60',
        'disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
    >
      {isLoading ? <Spinner size="sm" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}
