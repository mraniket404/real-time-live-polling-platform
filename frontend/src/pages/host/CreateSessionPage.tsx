import { useRef } from 'react';

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Presentation,
  Sparkles,
} from 'lucide-react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import {
  useForm,
  useWatch,
} from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { DashboardLayout } from '../../components/layout/DashboardLayout';

import { Button } from '../../components/ui/Button';

import { Input } from '../../components/ui/Input';

import { Textarea } from '../../components/ui/Textarea';

import { StatusBadge } from '../../components/ui/StatusBadge';

import {
  createSessionSchema,
} from '../../features/sessions/session.schemas';

import type {
  CreateSessionFormValues,
} from '../../features/sessions/session.schemas';

import {
  useCreateSession,
} from '../../features/sessions/session.hooks';

import {
  formatDateTime,
} from '../../utils/format-date';

import {
  getErrorMessage,
} from '../../utils/api-error';

export function CreateSessionPage() {
  const navigate = useNavigate();

  const createSession = useCreateSession();

  const submissionLock = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<CreateSessionFormValues>({
    resolver: zodResolver(
      createSessionSchema,
    ),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      description: '',
      scheduledAt: '',
    },
  });

  const title = useWatch({
    control,
    name: 'title',
  });

  const description = useWatch({
    control,
    name: 'description',
  });

  const scheduledAt = useWatch({
    control,
    name: 'scheduledAt',
  });

  const isSaving =
    isSubmitting || createSession.isPending;

  const onSubmit = async (
    values: CreateSessionFormValues,
  ) => {
    if (submissionLock.current) {
      return;
    }

    submissionLock.current = true;

    clearErrors('root');

    try {
      const session =
        await createSession.mutateAsync({
          title: values.title.trim(),

          description:
            values.description.trim() ||
            undefined,

          scheduledAt: values.scheduledAt
            ? new Date(
                values.scheduledAt,
              ).toISOString()
            : undefined,
        });

      navigate(
        `/host/sessions/${session.id}`,
        {
          replace: true,
        },
      );
    } catch (error) {
      setError('root.server', {
        message: getErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  return (
    <DashboardLayout>

      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 sm:space-y-8">

        {/* Back navigation */}

        <Link
          to="/host/dashboard"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted transition-colors hover:text-forest"
        >
          <ArrowLeft size={18} />

          Back to dashboard
        </Link>

        {/* Page heading */}

        <header>

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Session studio
          </p>

          <h1 className="responsive-heading font-bold text-forest">
            Create a session.
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Give your audience something
            to talk about.
          </p>

        </header>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8">

          {/* Create session form */}

          <section className="min-w-0 rounded-[2rem] bg-white p-4 shadow-soft sm:p-8">

            <div className="mb-6">

              <h2 className="font-display text-2xl font-bold text-forest">
                Session details
              </h2>

              <p className="mt-2 text-sm text-muted">
                Start with the basics.
                You can add questions later.
              </p>

            </div>

            <form
              noValidate
              onSubmit={handleSubmit(onSubmit)}
              className="w-full min-w-0 space-y-6"
            >

              <fieldset
                disabled={isSaving}
                className="min-w-0 space-y-6"
              >

                <Input
                  label="Session title"
                  placeholder="e.g. Weekly team feedback"
                  required
                  maxLength={200}
                  error={errors.title?.message}
                  {...register('title')}
                />

                <div className="min-w-0">

                  <Textarea
                    label="Description (optional)"
                    placeholder="What is this session about?"
                    rows={4}
                    maxLength={2000}
                    error={
                      errors.description?.message
                    }
                    {...register('description')}
                  />

                  <p className="mt-2 text-right text-xs text-muted">
                    {description.length}/2000
                  </p>

                </div>

                <Input
                  type="datetime-local"
                  label="Schedule (optional)"
                  helperText="Leave this empty to decide when to start later."
                  error={
                    errors.scheduledAt?.message
                  }
                  className="min-w-0"
                  {...register('scheduledAt')}
                />

              </fieldset>

              {errors.root?.server?.message && (
                <div
                  role="alert"
                  className="rounded-2xl bg-danger-soft p-4 text-sm leading-relaxed text-danger"
                >
                  {errors.root.server.message}
                </div>
              )}

              <div className="rounded-2xl bg-canvas p-4">

                <div className="flex items-start gap-3">

                  <Sparkles
                    size={20}
                    className="mt-0.5 shrink-0 text-forest"
                  />

                  <p className="text-xs leading-relaxed text-muted sm:text-sm">
                    Your session will be saved
                    as a draft. You can prepare
                    questions before going live.
                  </p>

                </div>

              </div>

              <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <Button
                  variant="outline"
                  disabled={isSaving}
                  onClick={() =>
                    navigate('/host/dashboard')
                  }
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  isLoading={isSaving}
                  rightIcon={
                    <ArrowRight size={18} />
                  }
                >
                  Create session
                </Button>

              </div>

            </form>

          </section>

          {/* Live preview */}

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">

            <p className="px-1 text-xs font-bold uppercase tracking-widest text-muted">
              Live preview
            </p>

            <div className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-5 text-white sm:p-8">

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 -z-10 size-72 rounded-full border border-pear/20"
              />

              <div className="mb-8 flex flex-wrap items-center justify-between gap-3">

                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-pear text-forest">

                  <Presentation size={28} />

                </div>

                <StatusBadge status="DRAFT" />

              </div>

              <h2 className="break-words font-display text-[clamp(1.5rem,3vw,2.5rem)] font-bold leading-tight tracking-tight">

                {title.trim() ||
                  'Your session title'}

              </h2>

              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-white/70">

                {description.trim() ||
                  'Your session description will appear here.'}

              </p>

              <div className="mt-8 border-t border-white/15 pt-5">

                <div className="flex items-start gap-3">

                  <CalendarDays
                    size={19}
                    className="mt-0.5 shrink-0 text-pear"
                  />

                  <div className="min-w-0">

                    <p className="text-xs text-white/60">
                      Schedule
                    </p>

                    <p className="mt-1 break-words text-sm font-bold">

                      {scheduledAt
                        ? formatDateTime(
                            scheduledAt,
                          )
                        : 'Not scheduled'}

                    </p>

                  </div>

                </div>

              </div>

            </div>

            <div className="rounded-3xl bg-clay p-5">

              <h3 className="font-display text-lg font-bold text-forest">
                What's next?
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-forest/80">
                Add polls and quizzes,
                prepare your questions and
                invite your audience when
                you're ready.
              </p>

            </div>

          </aside>

        </div>

      </div>

    </DashboardLayout>
  );
}