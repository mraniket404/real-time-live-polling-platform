import { useRef } from 'react';

import {
  CircleDot,
  ListChecks,
  Star,
  TextCursorInput,
  Plus,
  Trash2,
  Save,
  X,
} from 'lucide-react';

import {
  useForm,
  useFieldArray,
  useWatch,
} from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';

import {
  isChoicePoll,
} from '../../../types/poll.types';

import type {
  Poll,
  PollType,
} from '../../../types/poll.types';

import {
  pollFormSchema,
  getPollDefaultValues,
  getEditPollValues,
  toPollRequest,
} from '../poll.schemas';

import type {
  PollFormValues,
} from '../poll.schemas';

import {
  useCreatePoll,
  useUpdatePoll,
} from '../poll.hooks';

import {
  getErrorMessage,
} from '../../../utils/api-error';

import { PollPreview } from './PollPreview';

interface PollFormProps {
  sessionId: string;
  poll?: Poll;
  onSuccess: () => void;
  onCancel: () => void;
}

const pollTypes = [
  {
    value: 'SINGLE_CHOICE' as const,
    label: 'Single choice',
    description: 'Choose one answer',
    icon: CircleDot,
  },
  {
    value: 'MULTIPLE_CHOICE' as const,
    label: 'Multiple choice',
    description: 'Choose multiple answers',
    icon: ListChecks,
  },
  {
    value: 'RATING' as const,
    label: 'Rating',
    description: 'Rate on a scale',
    icon: Star,
  },
  {
    value: 'SHORT_TEXT' as const,
    label: 'Short text',
    description: 'Write an answer',
    icon: TextCursorInput,
  },
];

export function PollForm({
  sessionId,
  poll,
  onSuccess,
  onCancel,
}: PollFormProps) {
  const createPoll = useCreatePoll(
    sessionId,
  );

  const updatePoll = useUpdatePoll(
    sessionId,
  );

  const submissionLock = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    formState: {
      errors,
      isDirty,
      isSubmitting,
    },
  } = useForm<PollFormValues>({
    resolver: zodResolver(
      pollFormSchema,
    ),

    mode: 'onTouched',

    defaultValues: poll
      ? getEditPollValues(poll)
      : getPollDefaultValues(),
  });

  const {
    fields,
    append,
    remove,
  } = useFieldArray({
    control,
    name: 'options',
  });

  const values = useWatch({
    control,
  }) as PollFormValues;

  const isChoice = isChoicePoll(
    values.type,
  );

  const isEditing = Boolean(poll);

  const isSaving =
    isSubmitting ||
    createPoll.isPending ||
    updatePoll.isPending;

  const handleTypeChange = (
    type: PollType,
  ) => {
    if (type === values.type) {
      return;
    }

    setValue('type', type, {
      shouldDirty: true,
    });

    if (!isChoicePoll(type)) {
      setValue('isQuiz', false, {
        shouldDirty: true,
      });
    }

    if (
      type === 'SINGLE_CHOICE' ||
      !isChoicePoll(type)
    ) {
      getValues('options').forEach(
        (_, index) => {
          setValue(
            `options.${index}.isCorrect`,
            false,
            {
              shouldDirty: true,
            },
          );
        },
      );
    }

    clearErrors();
  };

  const handleQuizChange = (
    enabled: boolean,
  ) => {
    setValue('isQuiz', enabled, {
      shouldDirty: true,
    });

    if (!enabled) {
      getValues('options').forEach(
        (_, index) => {
          setValue(
            `options.${index}.isCorrect`,
            false,
            {
              shouldDirty: true,
            },
          );
        },
      );
    }

    clearErrors([
      'isQuiz',
      'points',
      'options',
    ]);
  };

  const handleCorrectAnswer = (
    selectedIndex: number,
    checked: boolean,
  ) => {
    if (
      values.type === 'SINGLE_CHOICE'
    ) {
      getValues('options').forEach(
        (_, index) => {
          setValue(
            `options.${index}.isCorrect`,
            index === selectedIndex,
            {
              shouldDirty: true,
            },
          );
        },
      );
    } else {
      setValue(
        `options.${selectedIndex}.isCorrect`,
        checked,
        {
          shouldDirty: true,
        },
      );
    }

    clearErrors('options');
  };

  const handleCancel = () => {
    if (
      isDirty &&
      !window.confirm(
        'Discard your unsaved changes?',
      )
    ) {
      return;
    }

    onCancel();
  };

  const onSubmit = async (
    formValues: PollFormValues,
  ) => {
    if (submissionLock.current) {
      return;
    }

    submissionLock.current = true;

    clearErrors('root');

    try {
      const payload =
        toPollRequest(formValues);

      if (poll) {
        await updatePoll.mutateAsync({
          pollId: poll.id,
          payload,
        });
      } else {
        await createPoll.mutateAsync(
          payload,
        );
      }

      onSuccess();
    } catch (error) {
      setError('root.server', {
        message: getErrorMessage(error),
      });
    } finally {
      submissionLock.current = false;
    }
  };

  const optionsError =
    errors.options?.root?.message ||
    errors.options?.message;

  return (
    <section className="min-w-0 rounded-[2rem] border border-line bg-white p-4 sm:p-7">

      {/* Form header */}

      <div className="mb-7 flex min-w-0 items-start justify-between gap-3">

        <div className="min-w-0">

          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
            Question builder
          </p>

          <h2 className="break-words font-display text-2xl font-bold text-forest sm:text-3xl">

            {isEditing
              ? 'Edit your question.'
              : 'Build your question.'}

          </h2>

          <p className="mt-2 text-sm text-muted">
            Create an engaging experience
            for your audience.
          </p>

        </div>

        <button
          type="button"
          aria-label="Close question builder"
          disabled={isSaving}
          onClick={handleCancel}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-soft text-forest"
        >
          <X size={20} />
        </button>

      </div>

      <div className="grid min-w-0 grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="min-w-0 space-y-6"
        >

          <fieldset
            disabled={isSaving}
            className="min-w-0 space-y-6"
          >

            {/* Poll type selection */}

            <div className="space-y-3">

              <p className="text-sm font-bold text-forest">
                Question type
              </p>

              <div
                role="group"
                aria-label="Question type"
                className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3"
              >

                {pollTypes.map((item) => {
                  const Icon = item.icon;

                  const selected =
                    values.type ===
                    item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        handleTypeChange(
                          item.value,
                        )
                      }
                      className={`
                        min-w-0 rounded-2xl
                        border p-3 text-left
                        transition-colors
                        sm:p-4
                        ${
                          selected
                            ? 'border-forest bg-pear'
                            : 'border-line bg-canvas hover:bg-soft'
                        }
                      `}
                    >

                      <Icon
                        size={24}
                        className="mb-3 text-forest"
                      />

                      <p className="break-words text-xs font-bold text-forest sm:text-sm">
                        {item.label}
                      </p>

                      <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                        {item.description}
                      </p>

                    </button>
                  );
                })}

              </div>

            </div>

            {/* Question */}

            <Textarea
              label="Your question"
              required
              rows={3}
              maxLength={500}
              placeholder="What would you like to ask?"
              error={errors.question?.message}
              {...register('question')}
            />

            {/* Quiz mode */}

            {isChoice && (
              <div className="min-w-0 space-y-4 rounded-2xl bg-canvas p-4">

                <label className="flex cursor-pointer items-start justify-between gap-3">

                  <div className="min-w-0">

                    <p className="text-sm font-bold text-forest">
                      Quiz mode
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Set correct answers and
                      award points.
                    </p>

                  </div>

                  <input
                    type="checkbox"
                    checked={values.isQuiz}
                    onChange={(event) =>
                      handleQuizChange(
                        event.target.checked,
                      )
                    }
                    className="mt-1 size-5 shrink-0 accent-forest"
                  />

                </label>

                {values.isQuiz && (
                  <Input
                    label="Quiz points"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    error={
                      errors.points?.message
                    }
                    {...register('points', {
                      valueAsNumber: true,
                    })}
                  />
                )}

              </div>
            )}

            {/* Choice options */}

            {isChoice && (
              <div className="min-w-0 space-y-3">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <p className="text-sm font-bold text-forest">
                    Answer options
                  </p>

                  <span className="text-xs text-muted">
                    {fields.length}/10
                  </span>

                </div>

                {values.isQuiz && (
                  <p className="rounded-xl bg-pear/30 p-3 text-xs leading-relaxed text-forest">

                    {values.type ===
                    'SINGLE_CHOICE'
                      ? 'Select exactly one correct answer.'
                      : 'Select one or more correct answers.'}

                  </p>
                )}

                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex min-w-0 items-start gap-2"
                  >

                    {values.isQuiz && (
                      <div className="flex h-12 shrink-0 items-center justify-center">

                        <input
                          type={
                            values.type ===
                            'SINGLE_CHOICE'
                              ? 'radio'
                              : 'checkbox'
                          }
                          name={
                            values.type ===
                            'SINGLE_CHOICE'
                              ? 'correct-answer'
                              : `correct-answer-${index}`
                          }
                          aria-label={`Mark option ${index + 1} as correct`}
                          checked={
                            values.options[index]
                              ?.isCorrect ?? false
                          }
                          onChange={(event) =>
                            handleCorrectAnswer(
                              index,
                              event.target.checked,
                            )
                          }
                          className="size-5 accent-forest"
                        />

                      </div>
                    )}

                    <div className="min-w-0 flex-1">

                      <Input
                        aria-label={`Option ${index + 1}`}
                        placeholder={`Option ${index + 1}`}
                        maxLength={200}
                        error={
                          errors.options?.[index]
                            ?.text?.message
                        }
                        {...register(
                          `options.${index}.text`,
                        )}
                      />

                    </div>

                    <button
                      type="button"
                      disabled={fields.length <= 2}
                      aria-label={`Remove option ${index + 1}`}
                      onClick={() =>
                        remove(index)
                      }
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger disabled:opacity-40"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>
                ))}

                {optionsError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-danger"
                  >
                    {optionsError}
                  </p>
                )}

                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  disabled={fields.length >= 10}
                  leftIcon={<Plus size={18} />}
                  onClick={() =>
                    append({
                      text: '',
                      isCorrect: false,
                    })
                  }
                >
                  Add option
                </Button>

              </div>
            )}

            {/* Rating configuration */}

            {values.type === 'RATING' && (
              <div className="min-w-0 space-y-3 rounded-2xl bg-canvas p-4">

                <h3 className="text-sm font-bold text-forest">
                  Rating scale
                </h3>

                <div className="grid min-w-0 grid-cols-2 gap-3">

                  <Input
                    label="Minimum"
                    type="number"
                    min={1}
                    max={9}
                    step={1}
                    error={
                      errors.ratingMin?.message
                    }
                    {...register('ratingMin', {
                      valueAsNumber: true,
                    })}
                  />

                  <Input
                    label="Maximum"
                    type="number"
                    min={2}
                    max={10}
                    step={1}
                    error={
                      errors.ratingMax?.message
                    }
                    {...register('ratingMax', {
                      valueAsNumber: true,
                    })}
                  />

                </div>

              </div>
            )}

            {/* Short text information */}

            {values.type === 'SHORT_TEXT' && (
              <div className="rounded-2xl bg-canvas p-4">

                <p className="text-sm font-bold text-forest">
                  Open-ended feedback
                </p>

                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Participants can submit a
                  written answer of up to
                  1000 characters.
                </p>

              </div>
            )}

          </fieldset>

          {errors.root?.server?.message && (
            <p
              role="alert"
              className="rounded-2xl bg-danger-soft p-4 text-sm text-danger"
            >
              {errors.root.server.message}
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
              variant="accent"
              isLoading={isSaving}
              disabled={isEditing && !isDirty}
              leftIcon={<Save size={18} />}
            >

              {isEditing
                ? 'Save changes'
                : 'Create question'}

            </Button>

          </div>

        </form>

        <PollPreview values={values} />

      </div>

    </section>
  );
}