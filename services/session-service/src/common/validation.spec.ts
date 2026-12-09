import {
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';

import {
  IsEmail,
  IsString,
  MinLength,
} from 'class-validator';

class TestValidationDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

describe('ValidationPipe', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  const metadata = {
    type: 'body' as const,
    metatype: TestValidationDto,
  };

  it('should accept valid input', async () => {
    const input = {
      email: 'test@example.com',
      password: 'test1234',
    };

    const result = await pipe.transform(
      input,
      metadata,
    );

    expect(result).toBeInstanceOf(
      TestValidationDto,
    );

    expect(result).toEqual(input);
  });

  it('should reject invalid email', async () => {
    await expect(
      pipe.transform(
        {
          email: 'invalid-email',
          password: 'test1234',
        },
        metadata,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject short password', async () => {
    await expect(
      pipe.transform(
        {
          email: 'test@example.com',
          password: '123',
        },
        metadata,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject unknown properties', async () => {
    await expect(
      pipe.transform(
        {
          email: 'test@example.com',
          password: 'test1234',
          role: 'ADMIN',
        },
        metadata,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});