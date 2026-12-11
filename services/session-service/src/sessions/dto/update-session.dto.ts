import { Transform } from 'class-transformer';
import {
  IsString,
  IsISO8601,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSessionDto {
  @ApiPropertyOptional({
    minLength: 3,
    maxLength: 200,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(3, 200)
  title?: string;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    maxLength: 2000,
  })
  @ValidateIf(
    (_, value) => value !== undefined && value !== null,
  )
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    format: 'date-time',
  })
  @ValidateIf(
    (_, value) => value !== undefined && value !== null,
  )
  @IsISO8601({
    strict: true,
    strictSeparator: true,
  })
  scheduledAt?: string | null;
}