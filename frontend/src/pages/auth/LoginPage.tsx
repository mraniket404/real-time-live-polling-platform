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
  AlertCircle,
} from 'lucide-react';

import { toast } from 'sonner';

import { AuthLayout } from '../../components/layout/AuthLayout';

import { Button } from '../../components/ui/Button';

import { Input } from '../../components/ui/Input';

import { PasswordInput } from '../../components/ui/PasswordInput';

import { useAuth } from '../../hooks/use-auth';

import {
  loginSchema,
} from '../../features/auth/auth.schemas';

import type {
  LoginFormValues,
} from '../../features/auth/auth.schemas';

import {
  ApiError,
  getErrorMessage,
} from '../../utils/api-error';

import {
  getRoleHomePath,
} from '../../utils/auth-navigation';

export function LoginPage() {
  const navigate = useNavigate();

  const { login, isLoggingIn } = useAuth();

  const [serverError, setServerError] =
    useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: '',
      password: '',
    },

    mode: 'onTouched',
  });

  const onSubmit = async (
    values: LoginFormValues,
  ) => {
    setServerError(null);

    try {
      const user = await login(values);

      toast.success(
        `Welcome back, ${user.name.split(' ')[0]}!`,
      );

      navigate(
        getRoleHomePath(user.role),
        { replace: true },
      );
    } catch (error: unknown) {
      if (
        error instanceof ApiError &&
        error.statusCode === 401
      ) {
        setServerError(
          'Incorrect email or password. Please try again.',
        );

        return;
      }

      if (
        error instanceof ApiError &&
        error.statusCode === 429
      ) {
        setServerError(
          'Too many sign-in attempts. Please wait a moment and try again.',
        );

        return;
      }

      setServerError(getErrorMessage(error));
    }
  };

  const isBusy =
    isSubmitting || isLoggingIn;

  return (
    <AuthLayout>

      {/* Heading */}
      <header className="mb-9">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-muted">
          Good to see you
        </p>

        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-forest sm:text-5xl">
          Welcome back.
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          Sign in to your LivePoll account.
        </p>
      </header>

      {/* API error */}
      {serverError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0"
          />

          <p>{serverError}</p>
        </div>
      )}

      {/* Login form */}
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
      >
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          leftIcon={<Mail size={18} />}
          error={errors.email?.message}
          disabled={isBusy}
          required
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          disabled={isBusy}
          required
          {...register('password')}
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={isBusy}
          rightIcon={<ArrowRight size={20} />}
          className="mt-3"
        >
          {isBusy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      {/* Registration navigation */}
      <div className="mt-8 border-t border-line pt-7 text-center">
        <p className="text-sm text-muted">
          New to LivePoll?
        </p>

        <Link
          to="/register"
          className="mt-2 inline-flex items-center gap-2 rounded-md text-sm font-bold text-forest underline-offset-4 hover:underline"
        >
          Create an account
          <ArrowRight size={16} />
        </Link>
      </div>

    </AuthLayout>
  );
}