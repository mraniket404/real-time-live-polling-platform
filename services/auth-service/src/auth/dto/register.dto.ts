import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  IsNotEmpty,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

import { MaxByteLength } from '../../common/validators/max-byte-length.decorator';

export class RegisterDto {
  @ApiProperty({
    example: 'Aniket Gosavi',
    minLength: 2,
    maxLength: 100,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  name!: string;

  @ApiProperty({
    example: 'aniket@example.com',
    maxLength: 255,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    example: 'ExamplePassword@123',
    minLength: 12,
    maxLength: 72,
    writeOnly: true,
    format: 'password',
    description: 'Password must not exceed 72 UTF-8 bytes.',
  })
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  @MaxByteLength(72)
  password!: string;
}