
import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class SubmitResponseDto {
  @ApiPropertyOptional({
    description: 'Selected option IDs for choice-based polls',
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 10,
    uniqueItems: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  optionIds?: string[];

  @ApiPropertyOptional({
    description: 'Numeric answer for rating polls',
    example: 4,
    minimum: 1,
    maximum: 10,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(10)
  ratingValue?: number;

  @ApiPropertyOptional({
    description: 'Text answer for short-text polls',
    example: 'The session was informative.',
    minLength: 1,
    maxLength: 1000,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  textAnswer?: string;
}
