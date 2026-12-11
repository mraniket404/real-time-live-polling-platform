import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import { MaxByteLength } from '../../common/validators/max-byte-length.decorator';

export class LoginDto {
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
    writeOnly: true,
    format: 'password',
    description: 'Password must not exceed 72 UTF-8 bytes.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  @MaxByteLength(72)
  password!: string;
}