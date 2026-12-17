import { forwardRef, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import {
  Eye,
  EyeOff,
  LockKeyhole,
} from 'lucide-react';
import { Input } from './Input';
type PasswordInputProps = Omit<
  ComponentPropsWithoutRef<typeof Input>,
  'type' | 'rightElement' | 'leftIcon'
>;
export const PasswordInput = forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(function PasswordInput(props, ref) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <Input
      {...props}
      ref={ref}
      type={isVisible ? 'text' : 'password'}
      leftIcon={<LockKeyhole size={18} />}
      rightElement={
        <button
          type="button"
          disabled={props.disabled}
          aria-label={
            isVisible ? 'Hide password' : 'Show password'
          }
          aria-pressed={isVisible}
          onClick={() =>
            setIsVisible((previous) => !previous)
          }
          className="rounded-lg p-2 text-muted hover:bg-soft hover:text-forest"
        >
          {isVisible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      }
    />
  );
});
