import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
} from 'typeorm';

import { PollType } from '../enums/poll-type.enum';
import { PollStatus } from '../enums/poll-status.enum';
import { Session } from '../../sessions/entities/session.entity';

@Entity({
  name: 'polls',
  schema: 'session',
})
@Index(
  'IDX_polls_session_position',
  ['sessionId', 'position'],
)
@Check('CK_polls_points', '"points" >= 0')
@Check('CK_polls_position', '"position" >= 1')
@Check(
  'CK_polls_quiz_points',
  '"is_quiz" = true OR "points" = 0',
)
@Check(
  'CK_polls_rating_range',
  `(
    "type" = 'RATING'
    AND "rating_min" IS NOT NULL
    AND "rating_max" IS NOT NULL
    AND "rating_min" < "rating_max"
  ) OR (
    "type" <> 'RATING'
    AND "rating_min" IS NULL
    AND "rating_max" IS NULL
  )`,
)
export class Poll {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'session_id',
    type: 'uuid',
  })
  sessionId: string;

  @ManyToOne(() => Session, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'session_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_polls_session',
  })
  session: Session;

  @Column({ type: 'text' })
  question: string;

  @Column({
    type: 'enum',
    enum: PollType,
    enumName: 'poll_type_enum',
  })
  type: PollType;

  @Column({
    type: 'enum',
    enum: PollStatus,
    enumName: 'poll_status_enum',
    default: PollStatus.DRAFT,
  })
  status: PollStatus;

  @Column({
    name: 'is_quiz',
    type: 'boolean',
    default: false,
  })
  isQuiz: boolean;

  @Column({
    type: 'integer',
    default: 0,
  })
  points: number;

  @Column({ type: 'integer' })
  position: number;

  @Column({
    name: 'rating_min',
    type: 'integer',
    nullable: true,
  })
  ratingMin: number | null;

  @Column({
    name: 'rating_max',
    type: 'integer',
    nullable: true,
  })
  ratingMax: number | null;

  @Column({
    name: 'opened_at',
    type: 'timestamptz',
    nullable: true,
  })
  openedAt: Date | null;

  @Column({
    name: 'closed_at',
    type: 'timestamptz',
    nullable: true,
  })
  closedAt: Date | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt: Date;
}