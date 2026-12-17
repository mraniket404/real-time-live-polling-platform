import { useRef } from 'react';

import {
  Radio,
  ArrowRight,
  KeyRound,
  MessageCircle,
  Trophy,
  ChartNoAxesColumn,
  ShieldCheck,
} from 'lucide-react';

import {
  useNavigate,
} from 'react-router-dom';

import {
  useForm,
  useWatch,
} from 'react-hook-form';

import {
  zodResolver,
} from '@hookform/resolvers/zod';

import {
  DashboardLayout,
} from '../../components/layout/DashboardLayout';

import {
  Button,
} from '../../components/ui/Button';

import {
  useAuth,
} from '../../hooks/use-auth';

import {
  useJoinSession,
} from '../../features/participant/participant.hooks';

import {
  joinSessionSchema,
} from '../../features/participant/participant.schemas';

import type {
  JoinSessionFormValues,
} from '../../features/participant/participant.schemas';

import {
  getErrorMessage,
} from '../../utils/api-error';

const features = [
  {
    icon: MessageCircle,
    title: 'Share your opinion',
    description:
      'Take part in live polls and share meaningful feedback.',
    background: 'bg-clay',
  },
  {
    icon: Trophy,
    title: 'Challenge yourself',
    description:
      'Answer quizzes, earn points and compete on the leaderboard.',
    background: 'bg-white',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'See the bigger picture',
    description:
      'Discover how the audience responds through live results.',
    background: 'bg-pear',
  },
];

export function ParticipantDashboardPage() {
  const navigate = useNavigate();

  const { user } = useAuth();

  const joinSession =
    useJoinSession();

  const submissionLock =
    useRef(false);

  const {
    control,
    register,
    setValue,
    setError,
    clearErrors,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<JoinSessionFormValues>({
    resolver: zodResolver(
      joinSessionSchema,
    ),

    defaultValues: {
      joinCode: '',
    },

    mode: 'onTouched',
  });

  const joinCode = useWatch({
    control,
    name: 'joinCode',
  });

  const isJoining =
    isSubmitting ||
    joinSession.isPending;

  const firstName =
    user?.name.trim().split(/\s+/)[0] ||
    'there';

  const onSubmit = async (
    values: JoinSessionFormValues,
  ) => {
    if (submissionLock.current) {
      return;
    }

    submissionLock.current = true;

    clearErrors('root');

    try {
      const response =
        await joinSession.mutateAsync(
          values,
        );

      navigate(
        `/participant/sessions/${response.session.id}`,
      );
    } catch (error) {
      setError('root.server', {
        message:
          getErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  return (
    <DashboardLayout>

      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-7 sm:space-y-10">

        {/* Welcome section */}

        <header className="min-w-0">

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Your workspace
          </p>

          <h1 className="responsive-heading break-words font-bold text-forest">
            Hello, {firstName}.
          </h1>

          <p className="mt-3 text-sm text-muted sm:text-base">
            Your voice makes a difference.
          </p>

        </header>

        {/* Join session hero */}

        <section className="relative isolate min-w-0 overflow-hidden rounded-[2rem] bg-forest p-4 text-white sm:p-8 lg:p-10">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 -z-10 size-96 rounded-full border border-pear/15"
          />

          <div className="grid min-w-0 grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">

            {/* Hero content */}

            <div className="min-w-0">

              <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-pear text-forest">

                <Radio size={28} />

              </div>

              <h2 className="break-words font-display text-[clamp(1.75rem,4vw,3.5rem)] font-bold leading-tight tracking-tight">

                Be part of the{' '}

                <span className="text-pear">
                  conversation.
                </span>

              </h2>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
                Join a live session, answer
                questions and make your
                opinion count.
              </p>

            </div>

            {/* Join form */}

            <div className="min-w-0 rounded-[1.75rem] bg-white p-4 text-forest sm:p-7">

              <div className="mb-5 flex items-center gap-3">

                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-soft">

                  <KeyRound size={22} />

                </div>

                <div className="min-w-0">

                  <h3 className="font-display text-xl font-bold">
                    Join a session
                  </h3>

                  <p className="mt-1 text-xs text-muted">
                    Enter the code from your host.
                  </p>

                </div>

              </div>

              <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="min-w-0 space-y-4"
              >

                <div className="min-w-0">

                  <label
                    htmlFor="join-code"
                    className="mb-2 block text-sm font-bold"
                  >
                    Session join code
                  </label>

                  <input
                    {...register('joinCode')}
                    id="join-code"
                    type="text"
                    maxLength={6}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={isJoining}
                    placeholder="ABC123"
                    aria-invalid={
                      Boolean(errors.joinCode)
                    }
                    aria-describedby="join-code-help"
                    onChange={(event) => {
                      const value =
                        event.target.value
                          .toUpperCase()
                          .replace(
                            /[^A-Z0-9]/g,
                            '',
                          )
                          .slice(0, 6);

                      setValue(
                        'joinCode',
                        value,
                        {
                          shouldDirty: true,
                          shouldValidate:
                            Boolean(
                              errors.joinCode,
                            ),
                        },
                      );

                      clearErrors('root');
                    }}
                    className={`
                      block h-16 w-full min-w-0
                      rounded-2xl border-2
                      bg-canvas px-2
                      text-center font-display
                      text-2xl font-bold
                      uppercase tracking-[0.2em]
                      text-forest outline-none
                      transition-colors
                      placeholder:text-muted/40
                      focus:border-forest
                      sm:text-3xl
                      ${
                        errors.joinCode
                          ? 'border-danger'
                          : 'border-line'
                      }
                    `}
                  />

                  <div
                    id="join-code-help"
                    className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted"
                  >

                    <span>
                      Six-character code
                    </span>

                    <span>
                      {joinCode.length}/6
                    </span>

                  </div>

                  {errors.joinCode?.message && (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-medium text-danger"
                    >
                      {errors.joinCode.message}
                    </p>
                  )}

                </div>

                {errors.root?.server?.message && (
                  <div
                    role="alert"
                    className="rounded-xl bg-danger-soft p-3 text-sm text-danger"
                  >
                    {errors.root.server.message}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="accent"
                  fullWidth
                  isLoading={isJoining}
                  disabled={
                    isJoining ||
                    joinCode.length !== 6
                  }
                  rightIcon={
                    <ArrowRight size={19} />
                  }
                >
                  Join live session
                </Button>

                <div className="flex items-center justify-center gap-2 text-xs text-muted">

                  <ShieldCheck
                    size={15}
                    className="shrink-0"
                  />

                  <span>
                    Secure session access
                  </span>

                </div>

              </form>

            </div>

          </div>

        </section>

        {/* Feature cards */}

        <section
          aria-label="What you can do"
          className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >

          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                key={feature.title}
                className={`
                  min-w-0 rounded-3xl
                  p-5 sm:p-6
                  ${feature.background}
                `}
              >

                <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-white/60 text-forest">

                  <Icon size={24} />

                </div>

                <h3 className="break-words font-display text-xl font-bold text-forest">

                  {feature.title}

                </h3>

                <p className="mt-3 text-sm leading-relaxed text-forest/75">

                  {feature.description}

                </p>

              </article>
            );
          })}

        </section>

      </div>

    </DashboardLayout>
  );
}