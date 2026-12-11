
import { BadRequestException } from '@nestjs/common';
import { CreatePollDto } from '../dto/create-poll.dto';
import { PollType } from '../enums/poll-type.enum';

export function validatePollConfiguration(
  dto: CreatePollDto,
): void {
  const isQuiz = dto.isQuiz ?? false;
  const points = dto.points ?? 0;
  const options = dto.options ?? [];

  const isChoicePoll =
    dto.type === PollType.SINGLE_CHOICE ||
    dto.type === PollType.MULTIPLE_CHOICE;

  // Validate quiz points.
  if (isQuiz && points <= 0) {
    throw new BadRequestException(
      'Quiz polls must have positive points',
    );
  }

  if (!isQuiz && points !== 0) {
    throw new BadRequestException(
      'Non-quiz polls must have zero points',
    );
  }

  // Only choice-based polls support quiz mode.
  if (isQuiz && !isChoicePoll) {
    throw new BadRequestException(
      'Quiz mode is supported only for choice polls',
    );
  }

  // Validate choice-based polls.
  if (isChoicePoll) {
    if (options.length < 2 || options.length > 10) {
      throw new BadRequestException(
        'Choice polls require between 2 and 10 options',
      );
    }

    const normalizedOptions = options.map((option) =>
      option.text.trim().toLowerCase(),
    );

    if (
      new Set(normalizedOptions).size !== options.length
    ) {
      throw new BadRequestException(
        'Duplicate poll options are not allowed',
      );
    }

    const correctOptionCount = options.filter(
      (option) => option.isCorrect === true,
    ).length;

    if (!isQuiz && correctOptionCount > 0) {
      throw new BadRequestException(
        'Non-quiz polls cannot contain correct answers',
      );
    }

    if (
      isQuiz &&
      dto.type === PollType.SINGLE_CHOICE &&
      correctOptionCount !== 1
    ) {
      throw new BadRequestException(
        'Single-choice quizzes require exactly one correct option',
      );
    }

    if (
      isQuiz &&
      dto.type === PollType.MULTIPLE_CHOICE &&
      correctOptionCount < 1
    ) {
      throw new BadRequestException(
        'Multiple-choice quizzes require at least one correct option',
      );
    }
  } else if (options.length > 0) {
    throw new BadRequestException(
      'Rating and short-text polls cannot contain options',
    );
  }

  // Validate rating configuration.
  if (dto.type === PollType.RATING) {
    if (
      dto.ratingMin == null ||
      dto.ratingMax == null
    ) {
      throw new BadRequestException(
        'Rating polls require minimum and maximum values',
      );
    }

    if (dto.ratingMin >= dto.ratingMax) {
      throw new BadRequestException(
        'Rating minimum must be less than rating maximum',
      );
    }
  } else if (
    dto.ratingMin != null ||
    dto.ratingMax != null
  ) {
    throw new BadRequestException(
      'Rating values are allowed only for rating polls',
    );
  }
}
