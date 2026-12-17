import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRefreshTokens1797489970192 implements MigrationInterface {
    name = 'AddRefreshTokens1797489970192'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "auth"."refresh_tokens" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL, "token_hash" character varying(64) NOT NULL, "family_id" uuid NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "replaced_by_token_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_a7838d2ba25be1342091b6695f1" UNIQUE ("token_hash"), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_expires_at" ON "auth"."refresh_tokens"  ("expires_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_family_id" ON "auth"."refresh_tokens"  ("family_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_user_id" ON "auth"."refresh_tokens"  ("user_id") `);
        await queryRunner.query(`ALTER TABLE "auth"."refresh_tokens" ADD CONSTRAINT "FK_refresh_tokens_user_id" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth"."refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_user_id"`);
        await queryRunner.query(`DROP INDEX "auth"."IDX_refresh_tokens_user_id"`);
        await queryRunner.query(`DROP INDEX "auth"."IDX_refresh_tokens_family_id"`);
        await queryRunner.query(`DROP INDEX "auth"."IDX_refresh_tokens_expires_at"`);
        await queryRunner.query(`DROP TABLE "auth"."refresh_tokens"`);
    }

}
