
import { ApiProperty } from '@nestjs/swagger';

export class SubmissionResponseDto {
  @ApiProperty({ format: 'uuid' })
  submissionId!: string;

  @ApiProperty({ format: 'uuid' })
  eventId!: string;

  @ApiProperty({ format: 'uuid' })
  pollId!: string;

  @ApiProperty({
    enum: ['QUEUED'],
  })
  status!: 'QUEUED';

  @ApiProperty({
    example: 'Response accepted for processing',
  })
  message!: string;

  @ApiProperty({ format: 'date-time' })
  submittedAt!: string;
}
