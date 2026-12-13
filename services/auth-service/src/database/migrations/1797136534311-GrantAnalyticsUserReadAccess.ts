import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class GrantAnalyticsUserReadAccess1797136534311
  implements MigrationInterface
{
  async up(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      GRANT SELECT (id, name)
      ON TABLE auth.users
      TO response_user
    `);
  }

  async down(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      REVOKE SELECT (id, name)
      ON TABLE auth.users
      FROM response_user
    `);
  }
}
