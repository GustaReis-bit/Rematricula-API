import { MigrationInterface, QueryRunner } from 'typeorm';

/** "Esqueci minha senha": hash do link enviado por e-mail e até quando ele vale. */
export class RedefinicaoSenha1796742770000 implements MigrationInterface {
  name = 'RedefinicaoSenha1796742770000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "token_redefinicao" character varying(64)`);
    await queryRunner.query(
      `ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "token_redefinicao_expira_em" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN "token_redefinicao_expira_em"`);
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN "token_redefinicao"`);
  }
}
