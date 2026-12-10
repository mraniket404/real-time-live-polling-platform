import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Unique,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Session } from '../../sessions/entities/session.entity';

@Entity({
  name: 'session_participants',
  schema: 'session',
})
@Unique(
  'UQ_session_participants_session_participant',
  ['sessionId', 'participantId'],
)
export class SessionParticipant {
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
    foreignKeyConstraintName:
      'FK_session_participants_session',
  })
  session: Session;

  @Column({
    name: 'participant_id',
    type: 'uuid',
  })
  participantId: string;

  @CreateDateColumn({
    name: 'joined_at',
    type: 'timestamptz',
  })
  joinedAt: Date;
}