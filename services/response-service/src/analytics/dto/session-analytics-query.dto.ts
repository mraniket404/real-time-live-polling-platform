import { Type } from 'class-transformer';

import {
  IsIn,
  IsInt,
  IsISO8601,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import {
  ApiPropertyOptional,
} from '@nestjs/swagger';

import type {
  AnalyticsPollType,
  AnalyticsPollStatus,
} from '../interfaces/analytics-access.interface';

export class SessionAnalyticsQueryDto {
  @ApiPropertyOptional({
    enum: [
      'SINGLE_CHOICE',
      'MULTIPLE_CHOICE',
      'RATING',
      'SHORT_TEXT',
    ],
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([
    'SINGLE_CHOICE',
    'MULTIPLE_CHOICE',
    'RATING',
    'SHORT_TEXT',
  ])
  pollType?: AnalyticsPollType;

  @ApiPropertyOptional({
    enum: [
      'DRAFT',
      'OPEN',
      'CLOSED',
    ],
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn([
    'DRAFT',
    'OPEN',
    'CLOSED',
  ])
  pollStatus?: AnalyticsPollStatus;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-01T00:00:00Z',
    description:
      'Include polls opened at or after this timestamp',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsISO8601({
    strict: true,
    strictSeparator: true,
  })
  @Matches(
    /T.*(?:Z|[+-]\d{2}:\d{2})$/,
    {
      message:
        'from must include a time and timezone',
    },
  )
  from?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-31T23:59:59Z',
    description:
      'Include polls opened at or before this timestamp',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsISO8601({
    strict: true,
    strictSeparator: true,
  })
  @Matches(
    /T.*(?:Z|[+-]\d{2}:\d{2})$/,
    {
      message:
        'to must include a time and timezone',
    },
  )
  to?: string;

  @ApiPropertyOptional({
    default: 5,
    minimum: 1,
    maximum: 20,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  topLimit: number = 5;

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