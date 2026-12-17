import {
  forwardRef,
  useId,
} from 'react';

import type {
  TextareaHTMLAttributes,
} from 'react';

import { cn } from '../../utils/cn';

interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaProps
>(function Textarea(
  {
    label,
    error,
    helperText,
    className,
    id,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId();

  const textareaId = id ?? generatedId;

  const messageId = `${textareaId}-message`;

  return (
    <div className="w-full min-w-0 space-y-2">

      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-bold text-forest"
        >
          {label}

          {required && (
            <span className="ml-1 text-danger">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        {...props}
        ref={ref}
        id={textareaId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error || helperText
            ? messageId
            : undefined
        }
        className={cn(
          'min-h-32 w-full min-w-0',
          'resize-y rounded-2xl',
          'border bg-white p-4',
          'text-sm leading-relaxed text-forest',
          'placeholder:text-muted/70',
          'transition-all duration-200',
          'focus:border-forest',
          'focus:outline-none',
          'focus:ring-4 focus:ring-pear/40',
          'disabled:bg-soft',
          error
            ? 'border-danger'
            : 'border-line',
          className,
        )}
      />

      {(error || helperText) && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn(
            'text-xs leading-relaxed',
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