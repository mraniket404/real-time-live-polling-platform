import { Transform } from 'class-transformer';

import {
  IsString,
  Matches,
  Length,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class JoinSessionDto {
  @ApiProperty({
    description: 'Unique six-character session join code',
    example: 'JS2026',
    minLength: 6,
    maxLength: 6,
  })
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toUpperCase()
      : value,
  )
  @IsString()
  @Length(6, 6)
  @Matches(/^[A-Z0-9]{6}$/, {
    message: 'Invalid session join code format',
  })
  joinCode!: string;
}