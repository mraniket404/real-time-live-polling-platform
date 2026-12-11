import {
  IsString,
  IsOptional,
  IsISO8601,
  Length,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

export class CreateSessionDto {
  @ApiProperty({
    example: 'JavaScript Fundamentals Workshop',
    minLength: 3,
    maxLength: 200,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(3, 200)
  title!: string;

  @ApiPropertyOptional({
    example: 'Interactive JavaScript learning session',
    maxLength: 2000,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    example: '2026-12-18T10:00:00.000Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsISO8601({
    strict: true,
    strictSeparator: true,
  })
  scheduledAt?: string;
}