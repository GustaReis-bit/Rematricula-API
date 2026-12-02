import { MigrationInterface, QueryRunner } from 'typeorm';

const TABELAS = ['usuarios', 'alunos', 'cursos', 'disciplinas', 'pre_requisitos', 'turmas', 'matriculas', 'periodos_letivos'];

/**
 * Ponto de partida do banco. Em um banco vazio, cria todas as tabelas. Em um banco que já as tem
 * (criado pelo antigo DB_SYNC), não mexe nelas: só garante o RLS e registra a migration como aplicada.
 */
export class EstruturaInicial1796224107742 implements MigrationInterface {
  name = 'EstruturaInicial1796224107742'

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('usuarios'))) await this.criarTabelas(queryRunner);

    // O Supabase expõe o schema public na internet. RLS ativo e sem políticas bloqueia esse acesso;
    // a API não é afetada, porque conecta como dona das tabelas.
    for (const tabela of [...TABELAS, 'migrations']) {
      await queryRunner.query(`ALTER TABLE "${tabela}" ENABLE ROW LEVEL SECURITY`);
    }
  }

  public async down(): Promise<void> {
    throw new Error('A estrutura inicial não pode ser desfeita: isso apagaria todos os dados.');
  }

  private async criarTabelas(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."situacao_matricula" AS ENUM('MATRICULADO', 'APROVADO', 'REPROVADO')
    `);
    await queryRunner.query(`
      CREATE TABLE "matriculas" (
        "id" SERIAL NOT NULL,
        "situacao" "public"."situacao_matricula" NOT NULL DEFAULT 'MATRICULADO',
        "data_matricula" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "aluno_id" integer NOT NULL,
        "turma_id" integer NOT NULL,
        CONSTRAINT "uq_matricula_aluno_turma" UNIQUE ("aluno_id", "turma_id"),
        CONSTRAINT "PK_4426123ba70495e947e719693b6" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."usuario_role" AS ENUM('admin', 'aluno')
    `);
    await queryRunner.query(`
      CREATE TABLE "usuarios" (
        "id" SERIAL NOT NULL,
        "nome" character varying(120) NOT NULL,
        "email" character varying(160) NOT NULL,
        "senha" character varying NOT NULL,
        "role" "public"."usuario_role" NOT NULL,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_446adfc18b35418aac32ae0b7b5" UNIQUE ("email"),
        CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "alunos" (
        "id" SERIAL NOT NULL,
        "ra" character varying(20) NOT NULL,
        "usuario_id" integer NOT NULL,
        "curso_id" integer NOT NULL,
        CONSTRAINT "UQ_10966272854c55f95c9f941828b" UNIQUE ("ra"),
        CONSTRAINT "REL_cc801e8cdad758153842dd41cf" UNIQUE ("usuario_id"),
        CONSTRAINT "PK_0090f2d8573e71e8e4e274db905" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "cursos" (
        "id" SERIAL NOT NULL,
        "nome" character varying(120) NOT NULL,
        "sigla" character varying(10) NOT NULL,
        CONSTRAINT "UQ_7d39a85f26d51e708aee523dac1" UNIQUE ("sigla"),
        CONSTRAINT "PK_391c5a635ef6b4bd0a46cb75653" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "pre_requisitos" (
        "id" SERIAL NOT NULL,
        "disciplina_id" integer NOT NULL,
        "requisito_id" integer NOT NULL,
        CONSTRAINT "uq_prerequisito_disciplina_requisito" UNIQUE ("disciplina_id", "requisito_id"),
        CONSTRAINT "PK_1ec78869cbe50cd19c01753bc47" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "disciplinas" (
        "id" SERIAL NOT NULL,
        "codigo" character varying(20) NOT NULL,
        "nome" character varying(120) NOT NULL,
        "carga_horaria" integer NOT NULL,
        "curso_id" integer NOT NULL,
        CONSTRAINT "UQ_d1f19500f053e15bc28b9c71282" UNIQUE ("codigo"),
        CONSTRAINT "PK_63ac31213d82b3a8e99c1a6c4a3" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."dia_semana" AS ENUM(
        'SEGUNDA',
        'TERCA',
        'QUARTA',
        'QUINTA',
        'SEXTA',
        'SABADO'
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "turmas" (
        "id" SERIAL NOT NULL,
        "professor" character varying(120) NOT NULL,
        "dia_semana" "public"."dia_semana" NOT NULL,
        "hora_inicio" character varying(5) NOT NULL,
        "hora_fim" character varying(5) NOT NULL,
        "periodo_letivo" character varying(6) NOT NULL,
        "vagas" integer NOT NULL,
        "disciplina_id" integer NOT NULL,
        CONSTRAINT "PK_dc45a711f2b6358996a1ab1be6f" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "periodos_letivos" (
        "codigo" character varying(6) NOT NULL,
        "inicio_rematricula" TIMESTAMP WITH TIME ZONE NOT NULL,
        "fim_rematricula" TIMESTAMP WITH TIME ZONE NOT NULL,
        "atual" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_5f1cf984f6138a8f416aecbb047" PRIMARY KEY ("codigo")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "matriculas"
      ADD CONSTRAINT "FK_e5ef6cd1ffd137626b677735d5d" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "matriculas"
      ADD CONSTRAINT "FK_3f74236ffa6ce634d308ecdfc89" FOREIGN KEY ("turma_id") REFERENCES "turmas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "alunos"
      ADD CONSTRAINT "FK_cc801e8cdad758153842dd41cf5" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "alunos"
      ADD CONSTRAINT "FK_5ee187f1ff222b8b3e1c7de2437" FOREIGN KEY ("curso_id") REFERENCES "cursos"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "pre_requisitos"
      ADD CONSTRAINT "FK_d5ba847a75d4b4ab06339627fa4" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "pre_requisitos"
      ADD CONSTRAINT "FK_d72f84e3a7ffdaf38b362715d08" FOREIGN KEY ("requisito_id") REFERENCES "disciplinas"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "disciplinas"
      ADD CONSTRAINT "FK_a2014c0d14f57c4cd38e10457ec" FOREIGN KEY ("curso_id") REFERENCES "cursos"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "turmas"
      ADD CONSTRAINT "FK_0e7df9e1ea09e463dd86801f86c" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }
}
