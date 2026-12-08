import { MigrationInterface, QueryRunner } from 'typeorm';

/** Carga horária máxima que cada aluno pode cursar num período. Sem valor, não há limite. */
export class CargaHorariaMaxima1796745799000 implements MigrationInterface {
  name = 'CargaHorariaMaxima1796745799000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "periodos_letivos" ADD COLUMN IF NOT EXISTS "carga_horaria_maxima" integer`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "periodos_letivos" DROP COLUMN "carga_horaria_maxima"`);
  }
}
