import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';

export class LoginResponseDto {
  @ApiProperty({
    description: 'Signed RS256 JWT access token',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'Bearer',
    enum: ['Bearer'],
  })
  tokenType!: 'Bearer';

  @ApiProperty({
    example: 900,
    description: 'Token lifetime in seconds',
  })
  expiresIn!: number;

  @ApiProperty({
    type: UserResponseDto,
  })
  user!: UserResponseDto;
}