import { MigrationInterface, QueryRunner } from "typeorm";

export class AddResponseCrossSchemaConstraints1796883902184 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    ALTER TABLE "response"."responses"
    ADD CONSTRAINT "FK_responses_poll"
    FOREIGN KEY ("poll_id")
    REFERENCES "session"."polls" ("id")
    ON DELETE RESTRICT
    ON UPDATE NO ACTION
  `);

  await queryRunner.query(`
    ALTER TABLE "response"."responses"
    ADD CONSTRAINT "FK_responses_participant"
    FOREIGN KEY ("participant_id")
    REFERENCES "auth"."users" ("id")
    ON DELETE RESTRICT
    ON UPDATE NO ACTION
  `);

  await queryRunner.query(`
    ALTER TABLE "response"."response_options"
    ADD CONSTRAINT "FK_response_options_option"
    FOREIGN KEY ("option_id")
    REFERENCES "session"."options" ("id")
    ON DELETE RESTRICT
    ON UPDATE NO ACTION
  `);
}

public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    ALTER TABLE "response"."response_options"
    DROP CONSTRAINT "FK_response_options_option"
  `);

  await queryRunner.query(`
    ALTER TABLE "response"."responses"
    DROP CONSTRAINT "FK_responses_participant"
  `);

  await queryRunner.query(`
    ALTER TABLE "response"."responses"
    DROP CONSTRAINT "FK_responses_poll"
  `);
}

}
