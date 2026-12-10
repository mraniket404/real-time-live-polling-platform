import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialResponseSchema1796883306927 implements MigrationInterface {
    name = 'InitialResponseSchema1796883306927'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "response"."responses" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "event_id" uuid NOT NULL, "poll_id" uuid NOT NULL, "participant_id" uuid NOT NULL, "text_answer" text, "rating_value" integer, "score" integer NOT NULL DEFAULT '0', "submitted_at" TIMESTAMP WITH TIME ZONE NOT NULL, "processed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_responses_poll_participant" UNIQUE ("poll_id", "participant_id"), CONSTRAINT "UQ_responses_event_id" UNIQUE ("event_id"), CONSTRAINT "CK_responses_answer_type" CHECK ("text_answer" IS NULL OR "rating_value" IS NULL), CONSTRAINT "CK_responses_score" CHECK ("score" >= 0), CONSTRAINT "PK_be3bdac59bd243dff421ad7bf70" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_responses_participant_id" ON "response"."responses"  ("participant_id") `);
        await queryRunner.query(`CREATE TABLE "response"."response_options" ("response_id" uuid NOT NULL, "option_id" uuid NOT NULL, CONSTRAINT "PK_ab64197d5f294a50a84a76847f7" PRIMARY KEY ("response_id", "option_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_response_options_option_id" ON "response"."response_options"  ("option_id") `);
        await queryRunner.query(`ALTER TABLE "response"."response_options" ADD CONSTRAINT "FK_response_options_response" FOREIGN KEY ("response_id") REFERENCES "response"."responses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "response"."response_options" DROP CONSTRAINT "FK_response_options_response"`);
        await queryRunner.query(`DROP INDEX "response"."IDX_response_options_option_id"`);
        await queryRunner.query(`DROP TABLE "response"."response_options"`);
        await queryRunner.query(`DROP INDEX "response"."IDX_responses_participant_id"`);
        await queryRunner.query(`DROP TABLE "response"."responses"`);
    }

}
