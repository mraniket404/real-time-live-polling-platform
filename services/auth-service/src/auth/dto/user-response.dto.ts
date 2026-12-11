import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../users/enums/user-role.enum';

export class UserResponseDto {
  @ApiProperty({
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    example: 'Aniket Gosavi',
  })
  name!: string;

  @ApiProperty({
    example: 'aniket@example.com',
  })
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.PARTICIPANT,
  })
  role!: UserRole;
}