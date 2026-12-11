
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';

import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { PollType } from '../enums/poll-type.enum';
import { PollStatus } from '../enums/poll-status.enum';

export class PollQueryDto {
  @ApiPropertyOptional({
    example: 'JavaScript',
    maxLength: 200,
  })
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({
    enum: PollType,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(PollType)
  type?: PollType;

  @ApiPropertyOptional({
    enum: PollStatus,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(PollStatus)
  status?: PollStatus;

  @ApiPropertyOptional({
    type: Boolean,
    example: true,
  })
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;

    return value;
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isQuiz?: boolean;

  @ApiPropertyOptional({
    default: 1,
    minimum: 1,
    maximum: 100000,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page: number = 1;

  @ApiPropertyOptional({
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
