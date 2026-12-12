
import {
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';

import { SubmitResponseDto } from './submit-response.dto';

describe('SubmitResponseDto', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  const optionOne =
    '00000003-0000-4000-8000-000000000001';

  const optionTwo =
    '00000003-0000-4000-8000-000000000002';

  const validate = (body: Record<string, unknown>) =>
    pipe.transform(body, {
      type: 'body',
      metatype: SubmitResponseDto,
    });

  describe('Valid submissions', () => {
    it('should accept a single option', async () => {
      const result = await validate({
        optionIds: [optionOne],
      });

      expect(result.optionIds).toEqual([optionOne]);
    });

    it('should accept multiple options', async () => {
      const result = await validate({
        optionIds: [optionOne, optionTwo],
      });

      expect(result.optionIds).toHaveLength(2);
    });

    it('should accept a valid rating', async () => {
      const result = await validate({
        ratingValue: 5,
      });

      expect(result.ratingValue).toBe(5);
    });

    it('should accept minimum rating', async () => {
      const result = await validate({
        ratingValue: 1,
      });

      expect(result.ratingValue).toBe(1);
    });

    it('should accept maximum rating', async () => {
      const result = await validate({
        ratingValue: 10,
      });

      expect(result.ratingValue).toBe(10);
    });

    it('should accept a valid text answer', async () => {
      const result = await validate({
        textAnswer: 'Excellent session',
      });

      expect(result.textAnswer).toBe(
        'Excellent session',
      );
    });

    it('should trim text answers', async () => {
      const result = await validate({
        textAnswer: '  Excellent session  ',
      });

      expect(result.textAnswer).toBe(
        'Excellent session',
      );
    });
  });

  describe('Invalid option submissions', () => {
    it.each([
      ['empty array', []],
      ['duplicate options', [optionOne, optionOne]],
      ['invalid UUID', ['invalid-uuid']],
      ['non-array value', optionOne],
      ['numeric option', [123]],
      ['null value', null],
      [
        'more than ten options',
        Array.from(
          { length: 11 },
          (_, index) =>
            `00000003-0000-4000-8000-${String(
              index + 1,
            ).padStart(12, '0')}`,
        ),
      ],
    ])('should reject %s', async (_, value) => {
      await expect(
        validate({ optionIds: value }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('Invalid rating submissions', () => {
    it.each([
      ['zero rating', 0],
      ['negative rating', -1],
      ['rating above ten', 11],
      ['decimal rating', 4.5],
      ['string rating', '5'],
      ['null rating', null],
    ])('should reject %s', async (_, value) => {
      await expect(
        validate({ ratingValue: value }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('Invalid text submissions', () => {
    it.each([
      ['empty text', ''],
      ['whitespace-only text', '   '],
      ['text exceeding limit', 'a'.repeat(1001)],
      ['numeric text', 123],
      ['null text', null],
    ])('should reject %s', async (_, value) => {
      await expect(
        validate({ textAnswer: value }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('Unauthorized request properties', () => {
    it.each([
      ['participantId', optionOne],
      ['sessionId', optionOne],
      ['pollId', optionOne],
      ['eventId', optionOne],
      ['score', 100],
      ['isCorrect', true],
      ['pollType', 'SINGLE_CHOICE'],
      ['submittedAt', '2026-12-12T10:00:00Z'],
    ])('should reject injected %s', async (key, value) => {
      await expect(
        validate({
          optionIds: [optionOne],
          [key]: value,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
