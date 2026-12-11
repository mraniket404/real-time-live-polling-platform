
import {
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';

import { CreatePollDto } from './create-poll.dto';
import { PollType } from '../enums/poll-type.enum';

describe('CreatePollDto validation', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  const validPoll = {
    question: 'Which language do you prefer?',
    type: PollType.SINGLE_CHOICE,
    options: [
      { text: 'JavaScript' },
      { text: 'Java' },
    ],
  };

  const validate = (body: Record<string, unknown>) =>
    pipe.transform(body, {
      type: 'body',
      metatype: CreatePollDto,
    });

  it('should accept omitted optional fields', async () => {
    await expect(
      validate(validPoll),
    ).resolves.toBeInstanceOf(CreatePollDto);
  });

  it('should accept explicit false', async () => {
    await expect(
      validate({
        ...validPoll,
        isQuiz: false,
      }),
    ).resolves.toMatchObject({
      isQuiz: false,
    });
  });

  it.each([
    'isQuiz',
    'points',
    'ratingMin',
    'ratingMax',
    'options',
  ])('should reject null %s', async (field) => {
    await expect(
      validate({
        ...validPoll,
        [field]: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should reject null isCorrect', async () => {
    await expect(
      validate({
        ...validPoll,
        options: [
          { text: 'JavaScript', isCorrect: null },
          { text: 'Java' },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should reject null option elements', async () => {
    await expect(
      validate({
        ...validPoll,
        options: [null, { text: 'Java' }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should reject string boolean values', async () => {
    await expect(
      validate({
        ...validPoll,
        isQuiz: 'true',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should reject protected fields', async () => {
    await expect(
      validate({
        ...validPoll,
        status: 'OPEN',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should reject unknown nested option fields', async () => {
    await expect(
      validate({
        ...validPoll,
        options: [
          { text: 'JavaScript', position: 10 },
          { text: 'Java' },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
