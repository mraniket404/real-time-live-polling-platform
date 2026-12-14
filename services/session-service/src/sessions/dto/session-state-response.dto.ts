import { ApiProperty } from '@nestjs/swagger';

import {
  ParticipantSessionDto,
  ParticipantPollDto,
  ParticipantClosedPollDto,
} from './join-session-response.dto';

export class SessionStateResponseDto {
  @ApiProperty({
    format: 'uuid',
  })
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