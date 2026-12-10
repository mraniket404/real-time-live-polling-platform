import { MigrationInterface, QueryRunner } from "typeorm";

export class GrantResponsePollReadAccess1796885598090 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    GRANT SELECT ("id", "opened_at", "closed_at")
    ON TABLE "session"."polls"
    TO response_user
  `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    REVOKE SELECT ("id", "opened_at", "closed_at")
    ON TABLE "session"."polls"
    FROM response_user
  `);
}

}
