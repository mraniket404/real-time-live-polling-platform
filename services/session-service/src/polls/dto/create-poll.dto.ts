
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { PollType } from '../enums/poll-type.enum';
import { CreatePollOptionDto } from './create-poll-option.dto';

export class CreatePollDto {
  @ApiProperty({
    example: 'Which programming language do you prefer?',
    minLength: 3,
    maxLength: 500,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(3, 500)
  question: string;

  @ApiProperty({
    enum: PollType,
    example: PollType.SINGLE_CHOICE,
  })
  @IsEnum(PollType)
  type: PollType;

  @ApiPropertyOptional({
    default: false,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isQuiz?: boolean;

  @ApiPropertyOptional({
    example: 10,
    minimum: 0,
    maximum: 100,
    default: 0,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100)
  points?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    maximum: 10,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(10)
  ratingMin?: number;

  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 10,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(10)
  ratingMax?: number;

  @ApiPropertyOptional({
    type: [CreatePollOptionDto],
    maxItems: 10,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(10)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreatePollOptionDto)
  options?: CreatePollOptionDto[];
}
