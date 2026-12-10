import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
} from 'typeorm';

import { Poll } from '../../polls/entities/poll.entity';

@Entity({
  name: 'options',
  schema: 'session',
})
@Index(
  'IDX_options_poll_position',
  ['pollId', 'position'],
)
@Check(
  'CK_options_position',
  '"position" >= 1',
)
export class Option {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'poll_id',
    type: 'uuid',
  })
  pollId: string;

  @ManyToOne(() => Poll, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'poll_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_options_poll',
  })
  poll: Poll;

  @Column({
    type: 'text',
  })
  text: string;

  @Column({
    name: 'is_correct',
    type: 'boolean',
    default: false,
  })
  isCorrect: boolean;

  @Column({
    type: 'integer',
  })
  position: number;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}