import { join } from 'node:path';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

/** Conexão com o banco. Usada pela API e pelos comandos de migration, para os dois se conectarem igual. */
export function opcoesDoBanco(env: { DATABASE_URL: string; DB_SSL?: string; DB_LOGGING?: string }) {
  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    // Supabase exige SSL; um Postgres local normalmente não usa
    ssl: (env.DB_SSL ?? 'true') === 'true' ? { rejectUnauthorized: false } : false,
    // As tabelas só mudam por migrations (npm run db:migrate)
    synchronize: false,
    logging: env.DB_LOGGING === 'true',
    // Sem isso, uma rede instável faz a requisição ficar pendurada para sempre esperando o banco
    extra: { connectionTimeoutMillis: 10_000 },
  } satisfies PostgresConnectionOptions;
}

/** Onde estão as entidades e as migrations: .ts em src/ ou .js em dist/. */
export const ARQUIVOS_DO_BANCO = {
  entities: [join(__dirname, '../modules/**/*.entity{.ts,.js}')],
  migrations: [join(__dirname, '../database/migrations/*{.ts,.js}')],
};
