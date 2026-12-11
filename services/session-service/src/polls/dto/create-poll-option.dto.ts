
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';

export class CreatePollOptionDto {
  @ApiProperty({
    example: 'JavaScript',
    minLength: 1,
    maxLength: 200,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 200)
  text: string;

  @ApiPropertyOptional({
    example: false,
    default: false,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isCorrect?: boolean;
}
