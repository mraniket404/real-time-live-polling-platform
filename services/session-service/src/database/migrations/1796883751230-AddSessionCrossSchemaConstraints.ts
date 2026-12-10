import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSessionCrossSchemaConstraints1796883751230 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    ALTER TABLE "session"."sessions"
    ADD CONSTRAINT "FK_sessions_host"
    FOREIGN KEY ("host_id")
    REFERENCES "auth"."users" ("id")
    ON DELETE RESTRICT
    ON UPDATE NO ACTION
  `);

  await queryRunner.query(`
    ALTER TABLE "session"."session_participants"
    ADD CONSTRAINT "FK_session_participants_user"
    FOREIGN KEY ("participant_id")
    REFERENCES "auth"."users" ("id")
    ON DELETE RESTRICT
    ON UPDATE NO ACTION
  `);

  await queryRunner.query(`
    GRANT REFERENCES ("id")
    ON TABLE "session"."polls"
    TO response_user
  `);

  await queryRunner.query(`
    GRANT REFERENCES ("id")
    ON TABLE "session"."options"
    TO response_user
  `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    REVOKE REFERENCES ("id")
    ON TABLE "session"."options"
    FROM response_user
  `);

  await queryRunner.query(`
    REVOKE REFERENCES ("id")
    ON TABLE "session"."polls"
    FROM response_user
  `);

  await queryRunner.query(`
    ALTER TABLE "session"."session_participants"
    DROP CONSTRAINT "FK_session_participants_user"
  `);

  await queryRunner.query(`
    ALTER TABLE "session"."sessions"
    DROP CONSTRAINT "FK_sessions_host"
  `);
}

}
