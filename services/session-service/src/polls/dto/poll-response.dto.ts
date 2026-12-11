
import { ApiProperty } from '@nestjs/swagger';
import { PollType } from '../enums/poll-type.enum';
import { PollStatus } from '../enums/poll-status.enum';

export class PollOptionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'JavaScript' })
  text: string;

  @ApiProperty({ example: false })
  isCorrect: boolean;

  @ApiProperty({ example: 1 })
  position: number;
}

export class PollResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  sessionId: string;

  @ApiProperty({
    example: 'Which language do you prefer?',
  })
  question: string;

  @ApiProperty({ enum: PollType })
  type: PollType;

  @ApiProperty({ enum: PollStatus })
  status: PollStatus;

  @ApiProperty({ example: false })
  isQuiz: boolean;

  @ApiProperty({ example: 0 })
  points: number;

  @ApiProperty({ example: 1 })
  position: number;

  @ApiProperty({
    type: Number,
    nullable: true,
  })
  ratingMin: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
  })
  ratingMax: number | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  openedAt: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  closedAt: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
  })
  createdAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
  })
  updatedAt: Date;

  @ApiProperty({
    type: [PollOptionResponseDto],
  })
  options: PollOptionResponseDto[];
}
