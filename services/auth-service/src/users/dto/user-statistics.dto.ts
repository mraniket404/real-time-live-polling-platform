import { ApiProperty } from '@nestjs/swagger';

export class UserStatisticsDto {
  @ApiProperty({ example: 120 })
  total!: number;

  @ApiProperty({ example: 3 })
  admin!: number;

  @ApiProperty({ example: 25 })
  host!: number;

  @ApiProperty({ example: 92 })
  participant!: number;
}
