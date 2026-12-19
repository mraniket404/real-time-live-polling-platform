import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../enums/user-role.enum';

export class AdminUserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Aniket Gosavi' })
  name!: string;

  @ApiProperty({ example: 'aniket@example.com' })
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.PARTICIPANT,
  })
  role!: UserRole;

  @ApiProperty({
    example: '2026-12-19T07:30:00.000Z',
  })
  createdAt!: Date;
}
