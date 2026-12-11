import { ApiProperty } from '@nestjs/swagger';
import { SessionStatus } from '../enums/session-status.enum';

export class SessionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  hostId!: string;

  @ApiProperty({
    example: 'JavaScript Fundamentals Workshop',
  })
  title!: string;

  @ApiProperty({
    type: String,
    nullable: true,
  })
  description!: string | null;

  @ApiProperty({
    example: 'A7K9M2',
  })
  joinCode!: string;

  @ApiProperty({
    enum: SessionStatus,
    example: SessionStatus.DRAFT,
  })
  status!: SessionStatus;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  scheduledAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  startedAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  endedAt!: Date | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}