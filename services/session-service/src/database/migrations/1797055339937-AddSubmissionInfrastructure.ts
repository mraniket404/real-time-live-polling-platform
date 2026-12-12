import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';
export class AddSubmissionInfrastructure1797055339937
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE session.submission_requests (
        id UUID PRIMARY KEY,
        event_id UUID NOT NULL UNIQUE,
        poll_id UUID NOT NULL,
        participant_id UUID NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_submission_poll_participant
          UNIQUE (poll_id, participant_id),
        CONSTRAINT fk_submission_poll
          FOREIGN KEY (poll_id)
          REFERENCES session.polls(id)
          ON DELETE RESTRICT,
        CONSTRAINT fk_submission_participant
          FOREIGN KEY (participant_id)
          REFERENCES auth.users(id)
          ON DELETE RESTRICT,
        CONSTRAINT chk_submission_status
          CHECK (
            status IN (
              'QUEUED',
              'PUBLISHED',
              'PROCESSED',
              'FAILED'
            )
          )
      )
    `);
    await queryRunner.query(`
      CREATE TABLE session.outbox_events (
        id UUID PRIMARY KEY,
        topic VARCHAR(200) NOT NULL,
        partition_key VARCHAR(200) NOT NULL,
        payload JSONB NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        published_at TIMESTAMPTZ,
        CONSTRAINT chk_outbox_attempts
          CHECK (attempts >= 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX idx_outbox_pending
      ON session.outbox_events (
        next_attempt_at,
        created_at
      )
      WHERE published_at IS NULL
    `);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE session.outbox_events
    `);
    await queryRunner.query(`
      DROP TABLE session.submission_requests
    `);
  }
}