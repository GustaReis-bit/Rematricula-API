import { DataSource } from 'typeorm';
import dataSource from '../src/database/data-source';
import { limparBanco, migrar } from './ambiente';

describe('Migrations', () => {
  let banco: DataSource;

  beforeEach(async () => {
    await limparBanco();
    banco = new DataSource({ ...dataSource.options });
    await banco.initialize();
  });
  afterEach(() => banco?.destroy());

  const tabelasSemRls = () =>
    banco.query(
      `SELECT relname FROM pg_class
        WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p') AND NOT relrowsecurity`,
    );
  const diferencas = async () => (await banco.driver.createSchemaBuilder().log()).upQueries.map((q) => q.query);

  it('deixam o banco igual às entidades (se falhar, rode npm run db:generate)', async () => {
    expect(await diferencas()).not.toEqual([]);
    await migrar();
    expect(await diferencas()).toEqual([]);
  });

  it('deixam todas as tabelas com RLS', async () => {
    await migrar();
    expect(await banco.query('SELECT name FROM migrations')).not.toEqual([]);
    expect(await tabelasSemRls()).toEqual([]);
  });

  it('em um banco que já tem as tabelas, preservam os dados', async () => {
    await banco.synchronize();
    await banco.query(`INSERT INTO cursos (nome, sigla) VALUES ('Engenharia', 'ES')`);

    await migrar();
    await migrar(); // rodar de novo não faz nada

    expect(await banco.query('SELECT nome, sigla FROM cursos')).toEqual([{ nome: 'Engenharia', sigla: 'ES' }]);
    expect(await diferencas()).toEqual([]);
    expect(await tabelasSemRls()).toEqual([]);
  });

  it('desfazer a estrutura inicial é recusado e não apaga nada', async () => {
    await migrar();
    await banco.query(`INSERT INTO cursos (nome, sigla) VALUES ('Engenharia', 'ES')`);
    // As migrations seguintes podem ser desfeitas; a estrutura inicial, não
    for (let i = 1; i < banco.migrations.length; i++) await banco.undoLastMigration();
    await expect(banco.undoLastMigration()).rejects.toThrow('não pode ser desfeita');
    expect(await banco.query('SELECT sigla FROM cursos')).toEqual([{ sigla: 'ES' }]);
  });
});
