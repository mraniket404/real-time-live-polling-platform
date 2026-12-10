import { MigrationInterface, QueryRunner } from "typeorm";

export class GrantAuthReferences1796883586325 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    GRANT REFERENCES ("id")
    ON TABLE "auth"."users"
    TO session_service_user, response_user
  `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    REVOKE REFERENCES ("id")
    ON TABLE "auth"."users"
    FROM session_service_user, response_user
  `);
}

}
