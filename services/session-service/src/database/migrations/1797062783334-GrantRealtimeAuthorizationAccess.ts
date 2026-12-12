import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';
export class GrantRealtimeAuthorizationAccess1797062783334
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'GRANT SELECT (id, host_id, status) ON TABLE session.sessions TO response_user',
    );
    await queryRunner.query(
      'GRANT SELECT (session_id, participant_id) ON TABLE session.session_participants TO response_user',
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'REVOKE SELECT (session_id, participant_id) ON TABLE session.session_participants FROM response_user',
    );
    await queryRunner.query(
      'REVOKE SELECT (id, host_id, status) ON TABLE session.sessions FROM response_user',
    );
  }
}
