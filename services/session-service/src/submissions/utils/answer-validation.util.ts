
import { BadRequestException } from '@nestjs/common';

import { SubmitResponseDto } from '../dto/submit-response.dto';

export interface PollAnswerConfiguration {
  readonly type:
    | 'SINGLE_CHOICE'
    | 'MULTIPLE_CHOICE'
    | 'RATING'
    | 'SHORT_TEXT';

  readonly ratingMin: number | null;

  readonly ratingMax: number | null;

  readonly optionIds: readonly string[];
}

export type ValidatedPollAnswer =
  | {
      readonly pollType: 'SINGLE_CHOICE';
      readonly answer: {
        readonly optionIds: readonly [string];
      };
    }
  | {
      readonly pollType: 'MULTIPLE_CHOICE';
      readonly answer: {
        readonly optionIds: readonly [
          string,
          ...string[],
        ];
      };
    }
  | {
      readonly pollType: 'RATING';
      readonly answer: {
        readonly ratingValue: number;
      };
    }
  | {
      readonly pollType: 'SHORT_TEXT';
      readonly answer: {
        readonly textAnswer: string;
      };
    };

export function validatePollAnswer(
  poll: PollAnswerConfiguration,
  dto: SubmitResponseDto,
): ValidatedPollAnswer {
  const providedFields = [
    dto.optionIds !== undefined,
    dto.ratingValue !== undefined,
    dto.textAnswer !== undefined,
  ].filter(Boolean).length;

  if (providedFields !== 1) {
    throw new BadRequestException(
      'Exactly one answer type must be provided',
    );
  }

  switch (poll.type) {
    case 'SINGLE_CHOICE': {
      const optionIds = validateSelectedOptions(
        dto.optionIds,
        poll.optionIds,
      );

      if (optionIds.length !== 1) {
        throw new BadRequestException(
          'Single-choice polls require exactly one option',
        );
      }

      return {
        pollType: 'SINGLE_CHOICE',
        answer: {
          optionIds: [optionIds[0]!],
        },
      };
    }

    case 'MULTIPLE_CHOICE': {
      const optionIds = validateSelectedOptions(
        dto.optionIds,
        poll.optionIds,
      );

      const [first, ...remaining] = optionIds;

      if (first === undefined) {
        throw new BadRequestException(
          'Select at least one option',
        );
      }

      return {
        pollType: 'MULTIPLE_CHOICE',
        answer: {
          optionIds: [first, ...remaining],
        },
      };
    }

    case 'RATING': {
      const rating = dto.ratingValue;

      if (
        typeof rating !== 'number' ||
        !Number.isInteger(rating)
      ) {
        throw new BadRequestException(
          'Rating polls require an integer rating',
        );
      }

      if (
        poll.ratingMin === null ||
        poll.ratingMax === null ||
        poll.ratingMin >= poll.ratingMax
      ) {
        throw new Error(
          'Invalid poll rating configuration',
        );
      }

      if (
        rating < poll.ratingMin ||
        rating > poll.ratingMax
      ) {
        throw new BadRequestException(
          `Rating must be between ${poll.ratingMin} and ${poll.ratingMax}`,
        );
      }

      return {
        pollType: 'RATING',
        answer: {
          ratingValue: rating,
        },
      };
    }

    case 'SHORT_TEXT': {
      if (typeof dto.textAnswer !== 'string') {
        throw new BadRequestException(
          'Short-text polls require a text answer',
        );
      }

      const textAnswer = dto.textAnswer.trim();

      if (
        textAnswer.length === 0 ||
        Array.from(textAnswer).length > 1000
      ) {
        throw new BadRequestException(
          'Text answer must contain 1 to 1000 characters',
        );
      }

      return {
        pollType: 'SHORT_TEXT',
        answer: {
          textAnswer,
        },
      };
    }

    default:
      throw new Error('Unsupported poll type');
  }
}

function validateSelectedOptions(
  selectedOptions: string[] | undefined,
  allowedOptions: readonly string[],
): string[] {
  if (
    !Array.isArray(selectedOptions) ||
    selectedOptions.length === 0 ||
    selectedOptions.length > 10
  ) {
    throw new BadRequestException(
      'Select between 1 and 10 options',
    );
  }

  if (
    selectedOptions.some(
      (optionId) => typeof optionId !== 'string',
    )
  ) {
    throw new BadRequestException(
      'Option IDs must be strings',
    );
  }

  const normalizedOptions = selectedOptions.map(
    (optionId) => optionId.toLowerCase(),
  );

  const uniqueOptions = new Set(normalizedOptions);

  if (uniqueOptions.size !== normalizedOptions.length) {
    throw new BadRequestException(
      'Duplicate options are not allowed',
    );
  }

  const validOptions = new Set(
    allowedOptions.map(
      (optionId) => optionId.toLowerCase(),
    ),
  );

  for (const optionId of normalizedOptions) {
    if (!validOptions.has(optionId)) {
      throw new BadRequestException(
        'Selected option does not belong to this poll',
      );
    }
  }

  return normalizedOptions;
}
