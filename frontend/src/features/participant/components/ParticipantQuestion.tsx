import {
  useRef,
  useState,
  useEffect,
} from 'react';

import {
  Circle,
  CircleDot,
  Square,
  SquareCheck,
  Trophy,
  Send,
  CheckCircle2,
  Clock3,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import {
  Button,
} from '../../../components/ui/Button';

import {
  StatusBadge,
} from '../../../components/ui/StatusBadge';

import {
  useAuth,
} from '../../../hooks/use-auth';

import {
  POLL_TYPE_LABELS,
  isChoicePoll,
} from '../../../types/poll.types';

import type {
  ParticipantPoll,
} from '../../../types/participant.types';

import type {
  SubmitAnswerRequest,
  StoredSubmission,
} from '../../../types/submission.types';

import {
  useSubmitAnswer,
  useSubmissionStatus,
} from '../submission.hooks';

import {
  getStoredSubmission,
  saveSubmission,
} from '../../../utils/submission-storage';

import {
  getErrorMessage,
} from '../../../utils/api-error';

interface ParticipantQuestionProps {
  poll: ParticipantPoll;
  disabled?: boolean;
}

export function ParticipantQuestion({
  poll,
  disabled = false,
}: ParticipantQuestionProps) {
  const { user } = useAuth();

  const userId = user?.id ?? '';

  const submitAnswer =
    useSubmitAnswer();

  const submissionLock =
    useRef(false);

  const [
    selectedOptions,
    setSelectedOptions,
  ] = useState<string[]>([]);

  const [
    selectedRating,
    setSelectedRating,
  ] = useState<number | null>(null);

  const [textAnswer, setTextAnswer] =
    useState('');

  const [error, setError] =
    useState<string | null>(null);

  const [
    submission,
    setSubmission,
  ] = useState<StoredSubmission | null>(
    () =>
      userId
        ? getStoredSubmission(
            userId,
            poll.id,
          )
        : null,
  );

  const statusQuery =
    useSubmissionStatus(
      submission?.submissionId ?? '',
    );

  const currentStatus =
    statusQuery.data?.status ??
    submission?.status;

  useEffect(() => {
    if (
      !userId ||
      !submission ||
      !statusQuery.data
    ) {
      return;
    }

    saveSubmission(userId, {
      ...submission,
      status: statusQuery.data.status,
    });
  }, [
    userId,
    submission,
    statusQuery.data,
  ]);

  const isChoice =
    isChoicePoll(poll.type);

  const isSingle =
    poll.type === 'SINGLE_CHOICE';

  const ratingMin =
    poll.ratingMin;

  const ratingMax =
    poll.ratingMax;

  const validRating =
    ratingMin !== null &&
    ratingMax !== null &&
    Number.isInteger(ratingMin) &&
    Number.isInteger(ratingMax) &&
    ratingMin >= 1 &&
    ratingMax <= 10 &&
    ratingMin < ratingMax;

  const ratings =
    validRating
      ? Array.from(
          {
            length:
              ratingMax -
              ratingMin + 1,
          },
          (_, index) =>
            ratingMin + index,
        )
      : [];

  const isSubmitting =
    submitAnswer.isPending;

  const isLocked =
    disabled ||
    isSubmitting ||
    Boolean(submission) ||
    poll.status !== 'OPEN';

  const canSubmit =
    !isLocked &&
    (
      isSingle
        ? selectedOptions.length === 1
        : poll.type === 'MULTIPLE_CHOICE'
          ? selectedOptions.length > 0
          : poll.type === 'RATING'
            ? selectedRating !== null &&
              ratings.includes(selectedRating)
            : textAnswer.trim().length > 0 &&
              textAnswer.trim().length <= 1000
    );

  const handleOptionSelect = (
    optionId: string,
  ) => {
    if (isLocked) {
      return;
    }

    setError(null);

    if (isSingle) {
      setSelectedOptions([
        optionId,
      ]);

      return;
    }

    setSelectedOptions((previous) =>
      previous.includes(optionId)
        ? previous.filter(
            (id) => id !== optionId,
          )
        : [...previous, optionId],
    );
  };

  const handleSubmit = async () => {
    if (
      !canSubmit ||
      submissionLock.current
    ) {
      return;
    }

    let payload: SubmitAnswerRequest;

    if (isChoice) {
      payload = {
        optionIds: selectedOptions,
      };
    } else if (
      poll.type === 'RATING' &&
      selectedRating !== null
    ) {
      payload = {
        ratingValue: selectedRating,
      };
    } else if (
      poll.type === 'SHORT_TEXT'
    ) {
      payload = {
        textAnswer:
          textAnswer.trim(),
      };
    } else {
      return;
    }

    submissionLock.current = true;

    setError(null);

    try {
      const response =
        await submitAnswer.mutateAsync({
          pollId: poll.id,
          payload,
        });

      setSubmission({
        submissionId:
          response.submissionId,

        eventId:
          response.eventId,

        pollId:
          response.pollId,

        status:
          response.status,

        submittedAt:
          response.submittedAt,
      });
    } catch (requestError) {
      setError(
        getErrorMessage(requestError),
      );
    } finally {
      submissionLock.current = false;
    }
  };

  const isProcessed =
    currentStatus === 'PROCESSED';

  const isFailed =
    currentStatus === 'FAILED';

  return (
    <article className="min-w-0 rounded-[2rem] border border-line bg-white p-4 sm:p-7">

      {/* Header */}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">

        <p className="text-xs font-bold uppercase tracking-widest text-muted">
          Question {poll.position}
        </p>

        <StatusBadge
          status={poll.status}
        />

      </div>

      <p className="mt-4 text-xs font-semibold text-muted">
        {POLL_TYPE_LABELS[poll.type]}
      </p>

      <h2 className="mt-2 break-words font-display text-2xl font-bold leading-tight text-forest sm:text-3xl">
        {poll.question}
      </h2>

      {poll.isQuiz && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-clay/50 px-3 py-2 text-xs font-bold text-forest">

          <Trophy size={16} />

          {poll.points} points

        </div>
      )}

      {/* Submission confirmation */}

      {submission ? (
        <section
          role="status"
          aria-live="polite"
          className={`
            mt-6 min-w-0 rounded-3xl
            p-5 text-center sm:p-8
            ${
              isFailed
                ? 'bg-danger-soft'
                : isProcessed
                  ? 'bg-success-soft'
                  : 'bg-canvas'
            }
          `}
        >

          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-white">

            {isFailed ? (
              <AlertCircle
                size={30}
                className="text-danger"
              />
            ) : isProcessed ? (
              <CheckCircle2
                size={30}
                className="text-success"
              />
            ) : (
              <Clock3
                size={30}
                className="text-forest"
              />
            )}

          </div>

          <h3 className="font-display text-xl font-bold text-forest">

            {isFailed
              ? 'Answer processing failed'
              : isProcessed
                ? 'Answer recorded!'
                : 'Answer received!'}

          </h3>

          <p className="mt-3 text-sm leading-relaxed text-muted">

            {isFailed
              ? 'Your answer could not be processed. Please inform your host.'
              : isProcessed
                ? 'Your response has been recorded successfully.'
                : 'Your response is waiting to be processed. You do not need to submit again.'}

          </p>

          <div className="mt-4 flex justify-center">

            <StatusBadge
              status={
                currentStatus ??
                'QUEUED'
              }
            />

          </div>

          {!isProcessed && !isFailed && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-5"
              isLoading={
                statusQuery.isFetching
              }
              leftIcon={
                <RefreshCw size={16} />
              }
              onClick={() =>
                void statusQuery.refetch()
              }
            >
              Check answer status
            </Button>
          )}

          {statusQuery.isError && (
            <p className="mt-3 text-xs text-danger">
              Unable to refresh the answer status.
              Your accepted submission is still saved.
            </p>
          )}

        </section>
      ) : (
        <>

          {/* Choice voting */}

          {isChoice && (
            <div
              role="group"
              aria-label="Answer options"
              className="mt-6 space-y-3"
            >

              <p className="text-xs text-muted">

                {isSingle
                  ? 'Select one answer.'
                  : 'Select one or more answers.'}

              </p>

              {poll.options.map((option) => {
                const selected =
                  selectedOptions.includes(
                    option.id,
                  );

                const Icon = isSingle
                  ? selected
                    ? CircleDot
                    : Circle
                  : selected
                    ? SquareCheck
                    : Square;

                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isLocked}
                    aria-pressed={selected}
                    onClick={() =>
                      handleOptionSelect(
                        option.id,
                      )
                    }
                    className={`
                      flex min-h-14 w-full
                      min-w-0 items-center
                      gap-3 rounded-2xl
                      border p-4 text-left
                      transition-colors
                      disabled:opacity-60
                      ${
                        selected
                          ? 'border-forest bg-pear'
                          : 'border-line bg-canvas hover:bg-soft'
                      }
                    `}
                  >

                    <Icon
                      size={22}
                      className="shrink-0 text-forest"
                    />

                    <span className="min-w-0 flex-1 break-words text-sm font-bold text-forest">
                      {option.text}
                    </span>

                  </button>
                );
              })}

            </div>
          )}

          {/* Rating voting */}

          {poll.type === 'RATING' && (
            <div className="mt-6 space-y-3">

              <p className="text-xs text-muted">
                Select your rating.
              </p>

              <div
                role="group"
                aria-label="Rating options"
                className="flex flex-wrap gap-2"
              >

                {ratings.map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    disabled={isLocked}
                    aria-label={`Rate ${rating}`}
                    aria-pressed={
                      selectedRating === rating
                    }
                    onClick={() => {
                      setSelectedRating(
                        rating,
                      );

                      setError(null);
                    }}
                    className={`
                      flex size-12
                      items-center
                      justify-center
                      rounded-xl border
                      font-display text-lg
                      font-bold text-forest
                      transition-colors
                      disabled:opacity-60
                      ${
                        selectedRating === rating
                          ? 'border-forest bg-pear'
                          : 'border-line bg-canvas hover:bg-soft'
                      }
                    `}
                  >
                    {rating}
                  </button>
                ))}

              </div>

              {validRating ? (
                <div className="flex justify-between text-xs text-muted">

                  <span>
                    Lowest: {ratingMin}
                  </span>

                  <span>
                    Highest: {ratingMax}
                  </span>

                </div>
              ) : (
                <p className="text-xs text-danger">
                  Invalid rating configuration.
                </p>
              )}

            </div>
          )}

          {/* Short text voting */}

          {poll.type === 'SHORT_TEXT' && (
            <div className="mt-6 space-y-2">

              <label
                htmlFor={`answer-${poll.id}`}
                className="text-sm font-bold text-forest"
              >
                Your answer
              </label>

              <textarea
                id={`answer-${poll.id}`}
                value={textAnswer}
                maxLength={1000}
                rows={5}
                disabled={isLocked}
                placeholder="Share your thoughts..."
                onChange={(event) => {
                  setTextAnswer(
                    event.target.value,
                  );

                  setError(null);
                }}
                className="block w-full min-w-0 resize-y rounded-2xl border border-line bg-canvas p-4 text-base text-forest outline-none focus:border-forest"
              />

              <p className="text-right text-xs text-muted">
                {textAnswer.length}/1000
              </p>

            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 break-words rounded-xl bg-danger-soft p-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          {/* Submit action */}

          <Button
            type="button"
            variant="accent"
            fullWidth
            className="mt-6"
            disabled={!canSubmit}
            isLoading={isSubmitting}
            rightIcon={<Send size={18} />}
            onClick={() =>
              void handleSubmit()
            }
          >
            Submit answer
          </Button>

          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            You can submit only one answer
            for this question.
          </p>

        </>
      )}

    </article>
  );
}