import { ApiProperty } from '@nestjs/swagger';

import { SessionStatus } from '../enums/session-status.enum';
import { PollType } from '../../polls/enums/poll-type.enum';
import { PollStatus } from '../../polls/enums/poll-status.enum';

export class ParticipantOptionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty()
  position!: number;
}

export class ParticipantPollDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  question!: string;

  @ApiProperty({ enum: PollType })
  type!: PollType;

  @ApiProperty({ enum: PollStatus })
  status!: PollStatus;

  @ApiProperty()
  isQuiz!: boolean;

  @ApiProperty()
  points!: number;

  @ApiProperty()
  position!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
  })
  ratingMin!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
  })
  ratingMax!: number | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  openedAt!: Date | null;

  @ApiProperty({
    type: [ParticipantOptionDto],
  })
  options!: ParticipantOptionDto[];
}

// Participant-safe closed poll metadata.

export class ParticipantClosedPollDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  question!: string;

  @ApiProperty({ enum: PollType })
  type!: PollType;

  @ApiProperty({
    enum: [PollStatus.CLOSED],
  })
  status!: PollStatus.CLOSED;

  @ApiProperty()
  isQuiz!: boolean;

  @ApiProperty()
  position!: number;
}

export class ParticipantSessionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({
    type: String,
    nullable: true,
  })
  description!: string | null;

  @ApiProperty({ enum: SessionStatus })
  status!: SessionStatus;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  startedAt!: Date | null;
}

export class JoinSessionResponseDto {
  @ApiProperty()
  message!: string;

  @ApiProperty()
  alreadyJoined!: boolean;

  @ApiProperty({ format: 'uuid' })
  participantId!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
  })
  joinedAt!: Date;

  @ApiProperty({
    type: ParticipantSessionDto,
  })
  session!: ParticipantSessionDto;

  @ApiProperty({
    type: [ParticipantPollDto],
  })
  activePolls!: ParticipantPollDto[];

  @ApiProperty({
    type: [ParticipantClosedPollDto],
  })
  closedPolls!: ParticipantClosedPollDto[];
}