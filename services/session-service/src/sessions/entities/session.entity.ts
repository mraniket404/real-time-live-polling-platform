import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

import { SessionStatus } from '../enums/session-status.enum';

@Entity({
  name: 'sessions',
  schema: 'session',
})
@Index('IDX_sessions_host_id', ['hostId'])
@Index('IDX_sessions_status', ['status'])
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'host_id',
    type: 'uuid',
  })
  hostId: string;

  @Column({
    type: 'varchar',
    length: 200,
  })
  title: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description: string | null;

  @Column({
    name: 'join_code',
    type: 'varchar',
    length: 10,
    unique: true,
  })
  joinCode: string;

  @Column({
    type: 'enum',
    enum: SessionStatus,
    enumName: 'session_status_enum',
    default: SessionStatus.DRAFT,
  })
  status: SessionStatus;

  @Column({
    name: 'scheduled_at',
    type: 'timestamptz',
    nullable: true,
  })
  scheduledAt: Date | null;

  @Column({
    name: 'started_at',
    type: 'timestamptz',
    nullable: true,
  })
  startedAt: Date | null;

  @Column({
    name: 'ended_at',
    type: 'timestamptz',
    nullable: true,
  })
  endedAt: Date | null;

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