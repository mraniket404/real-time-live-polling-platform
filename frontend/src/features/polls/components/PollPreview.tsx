import {
  Circle,
  Square,
  AudioLines,
} from 'lucide-react';

import {
  isChoicePoll,
  POLL_TYPE_LABELS,
} from '../../../types/poll.types';

import type {
  PollFormValues,
} from '../poll.schemas';

interface PollPreviewProps {
  values: PollFormValues;
}

export function PollPreview({
  values,
}: PollPreviewProps) {
  const isChoice = isChoicePoll(
    values.type,
  );

  const validRating =
    Number.isInteger(values.ratingMin) &&
    Number.isInteger(values.ratingMax) &&
    values.ratingMin >= 1 &&
    values.ratingMax <= 10 &&
    values.ratingMin < values.ratingMax;

  const ratings = validRating
    ? Array.from(
        {
          length:
            values.ratingMax -
            values.ratingMin + 1,
        },
        (_, index) =>
          values.ratingMin + index,
      )
    : [];

  return (
    <aside className="min-w-0 space-y-4">

      <p className="text-xs font-bold uppercase tracking-widest text-muted">
        Participant preview
      </p>

      <div className="min-w-0 rounded-[2rem] bg-forest p-5 text-white sm:p-7">

        <div className="mb-6 flex items-center justify-between gap-2">

          <div className="flex items-center gap-2">

            <AudioLines
              size={22}
              className="text-pear"
            />

            <span className="font-display font-bold">
              LivePoll.
            </span>

          </div>

          <span className="rounded-full bg-white/10 px-3 py-2 text-xs text-pear">
            Preview
          </span>

        </div>

        <p className="mb-3 text-xs font-semibold text-pear">

          {POLL_TYPE_LABELS[values.type]}

          {values.isQuiz &&
            ` · ${values.points} points`}

        </p>

        <h3 className="break-words font-display text-2xl font-bold leading-tight sm:text-3xl">

          {values.question.trim() ||
            'Your question appears here.'}

        </h3>

        {isChoice && (
          <div className="mt-6 space-y-3">

            {values.options.map(
              (option, index) => (
                <div
                  key={index}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-forest-light p-4"
                >

                  {values.type ===
                  'SINGLE_CHOICE' ? (
                    <Circle
                      size={20}
                      className="shrink-0 text-pear"
                    />
                  ) : (
                    <Square
                      size={20}
                      className="shrink-0 text-pear"
                    />
                  )}

                  <span className="min-w-0 break-words text-sm font-semibold">

                    {option.text.trim() ||
                      `Option ${index + 1}`}

                  </span>

                </div>
              ),
            )}

          </div>
        )}

        {values.type === 'RATING' && (
          <div className="mt-6">

            {validRating ? (
              <div className="flex flex-wrap gap-2">

                {ratings.map((rating) => (
                  <div
                    key={rating}
                    className="flex size-11 items-center justify-center rounded-xl bg-forest-light font-bold text-pear"
                  >
                    {rating}
                  </div>
                ))}

              </div>
            ) : (
              <p className="text-sm text-white/70">
                Configure a valid rating range.
              </p>
            )}

          </div>
        )}

        {values.type === 'SHORT_TEXT' && (
          <div className="mt-6 min-h-32 rounded-2xl border border-white/10 bg-forest-light p-4 text-sm text-white/50">
            Write your answer here...
          </div>
        )}

        <div
          aria-hidden="true"
          className="mt-6 rounded-full bg-pear/30 px-5 py-4 text-center text-sm font-bold text-white/60"
        >
          Submit answer
        </div>

      </div>

      <p className="px-2 text-xs leading-relaxed text-muted">
        This is a visual preview. Participants
        will not see the correct answers while
        answering a quiz.
      </p>

    </aside>
  );
}