import { MigrationInterface, QueryRunner } from 'typeorm';
export class GrantResponseScoringAccess1797055535567
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'GRANT SELECT (session_id, type, is_quiz, points, rating_min, rating_max) ON session.polls TO response_user'
    );
    await queryRunner.query(
      'GRANT SELECT (id, poll_id, is_correct) ON session.options TO response_user'
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'REVOKE SELECT (id, poll_id, is_correct) ON session.options FROM response_user'
    );
    await queryRunner.query(
      'REVOKE SELECT (session_id, type, is_quiz, points, rating_min, rating_max) ON session.polls FROM response_user'
    );
  }
}