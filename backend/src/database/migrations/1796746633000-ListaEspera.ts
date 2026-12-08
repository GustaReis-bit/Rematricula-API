import { MigrationInterface, QueryRunner } from 'typeorm';

/** Fila de espera das turmas lotadas. */
export class ListaEspera1796746633000 implements MigrationInterface {
  name = 'ListaEspera1796746633000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "lista_espera" (
        "id" SERIAL NOT NULL,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "aluno_id" integer NOT NULL,
        "turma_id" integer NOT NULL,
        CONSTRAINT "uq_lista_espera_aluno_turma" UNIQUE ("aluno_id", "turma_id"),
        CONSTRAINT "PK_lista_espera" PRIMARY KEY ("id"),
        CONSTRAINT "FK_lista_espera_aluno" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lista_espera_turma" FOREIGN KEY ("turma_id") REFERENCES "turmas"("id") ON DELETE CASCADE
      )
    `);
    // Como as outras tabelas: o Supabase expõe o schema public, e RLS sem políticas bloqueia esse acesso
    await queryRunner.query(`ALTER TABLE "lista_espera" ENABLE ROW LEVEL SECURITY`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "lista_espera"`);
  }
}
