import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSessionSchema1796882657440 implements MigrationInterface {
    name = 'InitialSessionSchema1796882657440'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "session"."session_status_enum" AS ENUM('DRAFT', 'LIVE', 'ENDED')`);
        await queryRunner.query(`CREATE TABLE "session"."sessions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "host_id" uuid NOT NULL, "title" character varying(200) NOT NULL, "description" text, "join_code" character varying(10) NOT NULL, "status" "session"."session_status_enum" NOT NULL DEFAULT 'DRAFT', "scheduled_at" TIMESTAMP WITH TIME ZONE, "started_at" TIMESTAMP WITH TIME ZONE, "ended_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_6a9b538e45f4b83e937dcdb0d41" UNIQUE ("join_code"), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_sessions_status" ON "session"."sessions"  ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_sessions_host_id" ON "session"."sessions"  ("host_id") `);
        await queryRunner.query(`CREATE TYPE "session"."poll_type_enum" AS ENUM('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'RATING', 'SHORT_TEXT')`);
        await queryRunner.query(`CREATE TYPE "session"."poll_status_enum" AS ENUM('DRAFT', 'OPEN', 'CLOSED')`);
        await queryRunner.query(`CREATE TABLE "session"."polls" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "session_id" uuid NOT NULL, "question" text NOT NULL, "type" "session"."poll_type_enum" NOT NULL, "status" "session"."poll_status_enum" NOT NULL DEFAULT 'DRAFT', "is_quiz" boolean NOT NULL DEFAULT false, "points" integer NOT NULL DEFAULT '0', "position" integer NOT NULL, "rating_min" integer, "rating_max" integer, "opened_at" TIMESTAMP WITH TIME ZONE, "closed_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CK_polls_rating_range" CHECK ((
    "type" = 'RATING'
    AND "rating_min" IS NOT NULL
    AND "rating_max" IS NOT NULL
    AND "rating_min" < "rating_max"
  ) OR (
    "type" <> 'RATING'
    AND "rating_min" IS NULL
    AND "rating_max" IS NULL
  )), CONSTRAINT "CK_polls_quiz_points" CHECK ("is_quiz" = true OR "points" = 0), CONSTRAINT "CK_polls_position" CHECK ("position" >= 1), CONSTRAINT "CK_polls_points" CHECK ("points" >= 0), CONSTRAINT "PK_b9bbb8fc7b142553c518ddffbb6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_polls_session_position" ON "session"."polls"  ("session_id", "position") `);
        await queryRunner.query(`CREATE TABLE "session"."options" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "poll_id" uuid NOT NULL, "text" text NOT NULL, "is_correct" boolean NOT NULL DEFAULT false, "position" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CK_options_position" CHECK ("position" >= 1), CONSTRAINT "PK_d232045bdb5c14d932fba18d957" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_options_poll_position" ON "session"."options"  ("poll_id", "position") `);
        await queryRunner.query(`CREATE TABLE "session"."session_participants" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "session_id" uuid NOT NULL, "participant_id" uuid NOT NULL, "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_session_participants_session_participant" UNIQUE ("session_id", "participant_id"), CONSTRAINT "PK_f186de01f7f809e45eaa9bd5b84" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "session"."polls" ADD CONSTRAINT "FK_polls_session" FOREIGN KEY ("session_id") REFERENCES "session"."sessions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "session"."options" ADD CONSTRAINT "FK_options_poll" FOREIGN KEY ("poll_id") REFERENCES "session"."polls"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "session"."session_participants" ADD CONSTRAINT "FK_session_participants_session" FOREIGN KEY ("session_id") REFERENCES "session"."sessions"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "session"."session_participants" DROP CONSTRAINT "FK_session_participants_session"`);
        await queryRunner.query(`ALTER TABLE "session"."options" DROP CONSTRAINT "FK_options_poll"`);
        await queryRunner.query(`ALTER TABLE "session"."polls" DROP CONSTRAINT "FK_polls_session"`);
        await queryRunner.query(`DROP TABLE "session"."session_participants"`);
        await queryRunner.query(`DROP INDEX "session"."IDX_options_poll_position"`);
        await queryRunner.query(`DROP TABLE "session"."options"`);
        await queryRunner.query(`DROP INDEX "session"."IDX_polls_session_position"`);
        await queryRunner.query(`DROP TABLE "session"."polls"`);
        await queryRunner.query(`DROP TYPE "session"."poll_status_enum"`);
        await queryRunner.query(`DROP TYPE "session"."poll_type_enum"`);
        await queryRunner.query(`DROP INDEX "session"."IDX_sessions_host_id"`);
        await queryRunner.query(`DROP INDEX "session"."IDX_sessions_status"`);
        await queryRunner.query(`DROP TABLE "session"."sessions"`);
        await queryRunner.query(`DROP TYPE "session"."session_status_enum"`);
    }

}
