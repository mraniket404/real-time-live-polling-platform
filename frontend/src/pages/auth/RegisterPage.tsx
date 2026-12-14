import { useState } from 'react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import { useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
  ArrowRight,
  Mail,
  UserRound,
  AlertCircle,
} from 'lucide-react';

import { toast } from 'sonner';

import { AuthLayout } from '../../components/layout/AuthLayout';

import { Button } from '../../components/ui/Button';

import { Input } from '../../components/ui/Input';

import { PasswordInput } from '../../components/ui/PasswordInput';

import { useAuth } from '../../hooks/use-auth';

import {
  registerSchema,
} from '../../features/auth/auth.schemas';

import type {
  RegisterFormValues,
} from '../../features/auth/auth.schemas';

import {
  ApiError,
  getErrorMessage,
} from '../../utils/api-error';

export function RegisterPage() {
  const navigate = useNavigate();

  const {
    register: registerAccount,
  } = useAuth();

  const [serverError, setServerError] =
    useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),

    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },

    mode: 'onTouched',
  });

  const onSubmit = async (
    values: RegisterFormValues,
  ) => {
    setServerError(null);

    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      toast.success(
        'Your account is ready!',
        {
          description:
            'Sign in to join your first live session.',
        },
      );

      navigate('/login', {
        replace: true,
      });
    } catch (error: unknown) {
      if (
        error instanceof ApiError &&
        error.statusCode === 409
      ) {
        setError('email', {
          type: 'server',
          message:
            'An account with this email already exists.',
        });

        return;
      }

      setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthLayout>

      <header className="mb-7">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-muted">
          Join the conversation
        </p>

        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-forest sm:text-5xl">
          Make your voice heard.
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          Create an account to join live sessions
          and share your feedback.
        </p>
      </header>

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          <p>{serverError}</p>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <Input
          label="Full name"
          placeholder="Enter your name"
          autoComplete="name"
          leftIcon={<UserRound size={18} />}
          error={errors.name?.message}
          disabled={isSubmitting}
          required
          {...register('name')}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          leftIcon={<Mail size={18} />}
          error={errors.email?.message}
          disabled={isSubmitting}
          required
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          placeholder="Create a password"
          autoComplete="new-password"
          helperText="Use at least 12 characters."
          error={errors.password?.message}
          disabled={isSubmitting}
          required
          {...register('password')}
        />

        <PasswordInput
          label="Confirm password"
          placeholder="Enter your password again"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          disabled={isSubmitting}
          required
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          rightIcon={<ArrowRight size={20} />}
          className="mt-3"
        >
          {isSubmitting
            ? 'Creating your account...'
            : 'Create account'}
        </Button>
      </form>

      <div className="mt-7 border-t border-line pt-6 text-center">
        <p className="text-sm text-muted">
          Already have an account?{' '}

          <Link
            to="/login"
            className="font-bold text-forest underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>

    </AuthLayout>
  );
}