import { MigrationInterface, QueryRunner } from 'typeorm';

/** Registro das alterações feitas por usuários logados. */
export class Auditoria1796747453000 implements MigrationInterface {
  name = 'Auditoria1796747453000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auditoria" (
        "id" SERIAL NOT NULL,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "usuario_id" integer NOT NULL,
        "usuario_nome" character varying(120) NOT NULL,
        "usuario_email" character varying(160) NOT NULL,
        "perfil" character varying(10) NOT NULL,
        "metodo" character varying(6) NOT NULL,
        "rota" character varying(120) NOT NULL,
        "caminho" character varying(300) NOT NULL,
        "status" integer NOT NULL,
        "ip" character varying(64),
        "detalhes" jsonb NOT NULL DEFAULT '{}',
        CONSTRAINT "PK_auditoria" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "ix_auditoria_criado_em" ON "auditoria" ("criado_em")`);
    // Como as outras tabelas: o Supabase expõe o schema public, e RLS sem políticas bloqueia esse acesso
    await queryRunner.query(`ALTER TABLE "auditoria" ENABLE ROW LEVEL SECURITY`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "auditoria"`);
  }
}
