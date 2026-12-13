import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class GrantAnalyticsSessionReadAccess1797136595382
  implements MigrationInterface
{
  async up(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      GRANT SELECT (title)
      ON TABLE session.sessions
      TO response_user
    `);

    await queryRunner.query(`
      GRANT SELECT (
        question,
        status,
        position
      )
      ON TABLE session.polls
      TO response_user
    `);

    await queryRunner.query(`
      GRANT SELECT (
        text,
        position
      )
      ON TABLE session.options
      TO response_user
    `);

    await queryRunner.query(`
      GRANT SELECT (joined_at)
      ON TABLE session.session_participants
      TO response_user
    `);
  }

  async down(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      REVOKE SELECT (joined_at)
      ON TABLE session.session_participants
      FROM response_user
    `);

    await queryRunner.query(`
      REVOKE SELECT (
        text,
        position
      )
      ON TABLE session.options
      FROM response_user
    `);

    await queryRunner.query(`
      REVOKE SELECT (
        question,
        status,
        position
      )
      ON TABLE session.polls
      FROM response_user
    `);

    await queryRunner.query(`
      REVOKE SELECT (title)
      ON TABLE session.sessions
      FROM response_user
    `);
  }
}
