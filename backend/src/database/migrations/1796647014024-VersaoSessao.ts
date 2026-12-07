import { MigrationInterface, QueryRunner } from 'typeorm';

/** Versão da sessão de cada usuário: sobe a cada troca de senha e invalida os tokens anteriores. */
export class VersaoSessao1796647014024 implements MigrationInterface {
  name = 'VersaoSessao1796647014024'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // IF NOT EXISTS: um banco criado pelo antigo DB_SYNC com as entidades atuais já tem a coluna
    await queryRunner.query(`ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "versao_sessao" integer NOT NULL DEFAULT '0'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN "versao_sessao"`);
  }
}
