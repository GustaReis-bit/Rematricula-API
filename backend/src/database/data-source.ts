import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { ARQUIVOS_DO_BANCO, opcoesDoBanco } from '../config/database.config';

/** Usado só pelos comandos de migration. A API se conecta pelo AppModule. */

// Os testes apagam o banco: nunca podem enxergar a DATABASE_URL do .env
if (process.env.NODE_ENV !== 'test' && existsSync('.env')) process.loadEnvFile('.env');

const { DATABASE_URL, DB_SSL, DB_LOGGING } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL não definida. Preencha o backend/.env.');

export default new DataSource({ ...opcoesDoBanco({ DATABASE_URL, DB_SSL, DB_LOGGING }), ...ARQUIVOS_DO_BANCO });
