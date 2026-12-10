import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Unique,
  Check,
  Index,
} from 'typeorm';

@Entity({
  name: 'responses',
  schema: 'response',
})
@Index(
  'IDX_responses_participant_id',
  ['participantId'],
)
@Unique(
  'UQ_responses_event_id',
  ['eventId'],
)
@Unique(
  'UQ_responses_poll_participant',
  ['pollId', 'participantId'],
)
@Check(
  'CK_responses_score',
  '"score" >= 0',
)
@Check(
  'CK_responses_answer_type',
  '"text_answer" IS NULL OR "rating_value" IS NULL',
)
export class Response {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'event_id',
    type: 'uuid',
  })
  eventId: string;

  @Column({
    name: 'poll_id',
    type: 'uuid',
  })
  pollId: string;

  @Column({
    name: 'participant_id',
    type: 'uuid',
  })
  participantId: string;

  @Column({
    name: 'text_answer',
    type: 'text',
    nullable: true,
  })
  textAnswer: string | null;

  @Column({
    name: 'rating_value',
    type: 'integer',
    nullable: true,
  })
  ratingValue: number | null;

  @Column({
    type: 'integer',
    default: 0,
  })
  score: number;

  @Column({
    name: 'submitted_at',
    type: 'timestamptz',
  })
  submittedAt: Date;

  @CreateDateColumn({
    name: 'processed_at',
    type: 'timestamptz',
  })
  processedAt: Date;
}