import { useRef } from 'react';

import {
  ArrowLeft,
  Save,
  FilePenLine,
  LockKeyhole,
} from 'lucide-react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';

import { useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { z } from 'zod';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorState } from '../../components/common/ErrorState';

import {
  useSession,
  useUpdateSession,
} from '../../features/sessions/session.hooks';

import type {
  Session,
  UpdateSessionRequest,
} from '../../types/session.types';

import {
  getErrorMessage,
} from '../../utils/api-error';

const editSessionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter at least 3 characters.')
    .max(200, 'Title cannot exceed 200 characters.'),

  description: z
    .string()
    .trim()
    .max(
      2000,
      'Description cannot exceed 2000 characters.',
    ),

  scheduledAt: z.string(),
});

type EditSessionFormValues =
  z.infer<typeof editSessionSchema>;

function toLocalDateTime(
  value: string | null,
): string {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (number: number) =>
    String(number).padStart(2, '0');

  return (
    `${date.getFullYear()}-` +
    `${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  );
}

interface EditSessionFormProps {
  session: Session;
}

function EditSessionForm({
  session,
}: EditSessionFormProps) {
  const navigate = useNavigate();

  const updateSession = useUpdateSession();

  const submissionLock = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: {
      errors,
      isDirty,
      dirtyFields,
      isSubmitting,
    },
  } = useForm<EditSessionFormValues>({
    resolver: zodResolver(editSessionSchema),

    mode: 'onTouched',

    defaultValues: {
      title: session.title,

      description:
        session.description ?? '',

      scheduledAt: toLocalDateTime(
        session.scheduledAt,
      ),
    },
  });

  const isSaving =
    isSubmitting ||
    updateSession.isPending;

  const studioPath =
    `/host/sessions/${session.id}`;

  const handleCancel = () => {
    if (
      isDirty &&
      !window.confirm(
        'Discard your unsaved changes?',
      )
    ) {
      return;
    }

    navigate(studioPath);
  };

  const onSubmit = async (
    values: EditSessionFormValues,
  ) => {
    if (
      submissionLock.current ||
      !isDirty
    ) {
      return;
    }

    clearErrors('root');

    const payload: UpdateSessionRequest = {};

    if (dirtyFields.title) {
      payload.title = values.title.trim();
    }

    if (dirtyFields.description) {
      payload.description =
        values.description.trim() || null;
    }

    if (dirtyFields.scheduledAt) {
      if (!values.scheduledAt) {
        payload.scheduledAt = null;
      } else {
        const date = new Date(
          values.scheduledAt,
        );

        if (
          !Number.isFinite(date.getTime()) ||
          date.getTime() <= Date.now()
        ) {
          setError('scheduledAt', {
            message:
              'Choose a future date and time.',
          });

          return;
        }

        payload.scheduledAt =
          date.toISOString();
      }
    }

    submissionLock.current = true;

    try {
      await updateSession.mutateAsync({
        sessionId: session.id,
        payload,
      });

      navigate(studioPath, {
        replace: true,
      });
    } catch (error) {
      setError('root.server', {
        message: getErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  return (
    <section className="min-w-0 rounded-[2rem] bg-white p-4 shadow-soft sm:p-8">

      <div className="mb-7">

        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-pear text-forest">

          <FilePenLine size={26} />

        </div>

        <h2 className="font-display text-2xl font-bold text-forest">
          Session details
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          Update your session before going live.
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
            required
            maxLength={200}
            error={errors.title?.message}
            {...register('title')}
          />

          <Textarea
            label="Description (optional)"
            rows={5}
            maxLength={2000}
            placeholder="Describe your session..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Input
            type="datetime-local"
            label="Schedule (optional)"
            helperText="Choose a future date or leave empty."
            error={errors.scheduledAt?.message}
            className="min-w-0"
            {...register('scheduledAt')}
          />

        </fieldset>

        {errors.root?.server?.message && (
          <div
            role="alert"
            className="rounded-2xl bg-danger-soft p-4 text-sm text-danger"
          >
            {errors.root.server.message}
          </div>
        )}

        {!isDirty && (
          <p className="rounded-2xl bg-canvas p-4 text-sm text-muted">
            No unsaved changes.
          </p>
        )}

        <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row sm:justify-end">

          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={handleCancel}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={!isDirty || isSaving}
            isLoading={isSaving}
            leftIcon={<Save size={18} />}
          >
            Save changes
          </Button>

        </div>

      </form>

    </section>
  );
}

export function EditSessionPage() {
  const { sessionId = '' } = useParams();

  const sessionQuery = useSession(sessionId);

  const session = sessionQuery.data;

  return (
    <DashboardLayout>

      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-6">

        <Link
          to={`/host/sessions/${sessionId}`}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted hover:text-forest"
        >

          <ArrowLeft size={18} />

          Back to session studio

        </Link>

        <header>

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Session studio
          </p>

          <h1 className="responsive-heading font-bold text-forest">
            Edit session.
          </h1>

          <p className="mt-3 text-sm text-muted">
            Make your session ready for your audience.
          </p>

        </header>

        {sessionQuery.isPending && (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-4"
          >

            <Spinner size="lg" />

            <p className="text-sm text-muted">
              Loading session details...
            </p>

          </div>
        )}

        {sessionQuery.isError && (
          <ErrorState
            title="Unable to load session"
            message="Please try again."
            onRetry={() =>
              void sessionQuery.refetch()
            }
            isRetrying={
              sessionQuery.isFetching
            }
          />
        )}

        {sessionQuery.isSuccess &&
          session &&
          session.status !== 'DRAFT' && (
            <section className="rounded-3xl bg-white p-6 text-center">

              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-clay text-forest">

                <LockKeyhole size={26} />

              </div>

              <h2 className="font-display text-xl font-bold text-forest">
                Session cannot be edited
              </h2>

              <p className="mt-3 text-sm text-muted">
                Only draft sessions can be edited.
              </p>

              <Link
                to={`/host/sessions/${session.id}`}
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-bold text-white"
              >
                Return to studio
              </Link>

            </section>
          )}

        {sessionQuery.isSuccess &&
          session?.status === 'DRAFT' && (
            <EditSessionForm
              key={session.id}
              session={session}
            />
          )}

      </div>

    </DashboardLayout>
  );
}