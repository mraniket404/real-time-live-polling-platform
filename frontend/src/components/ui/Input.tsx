import { forwardRef, useId } from 'react';

import type {
  InputHTMLAttributes,
  ReactNode,
} from 'react';

import { cn } from '../../utils/cn';

interface InputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export const Input = forwardRef<
  HTMLInputElement,
  InputProps
>(function Input(
  {
    label,
    error,
    helperText,
    leftIcon,
    rightElement,
    className,
    id,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-bold text-forest"
        >
          {label}

          {required && (
            <span className="ml-1 text-danger">*</span>
          )}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted"
          >
            {leftIcon}
          </span>
        )}

        <input
          {...props}
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error || helperText ? messageId : undefined
          }
          className={cn(
            'min-h-14 w-full rounded-2xl',
            'border bg-porcelain px-4',
            'text-sm text-forest',
            'placeholder:text-muted/70',
            'transition-all duration-200',
            'focus:border-forest',
            'focus:ring-4 focus:ring-pear/40',
            'focus:outline-none',
            'disabled:bg-soft',
            error ? 'border-danger' : 'border-line',
            Boolean(leftIcon) && 'pl-12',
            Boolean(rightElement) && 'pr-12',
            className,
          )}
        />

        {rightElement && (
          <div className="absolute inset-y-0 right-3 flex items-center">
            {rightElement}
          </div>
        )}
      </div>

      {(error || helperText) && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn(
            'text-xs',
            error
              ? 'font-medium text-danger'
              : 'text-muted',
          )}
        >
          {error || helperText}
        </p>
      )}
    </div>
  );
});