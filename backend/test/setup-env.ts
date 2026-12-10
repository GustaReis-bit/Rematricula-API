/**
 * Ambiente dos testes. Definido antes de carregar a aplicação, então tem prioridade sobre o .env.
 *
 * Os testes APAGAM o banco. Por isso só aceitam um banco local cujo nome termine em "_test";
 * a DATABASE_URL do .env (Supabase) nunca é usada.
 */
const url = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:test@127.0.0.1:55433/rematricula_test';
const { hostname, pathname, search } = new URL(url);

// Sem parâmetros na URL: "?host=..." faria o driver conectar em outro lugar
if (!['localhost', '127.0.0.1'].includes(hostname) || !pathname.endsWith('_test') || search) {
  throw new Error('Testes só rodam em banco local com nome terminado em "_test" (eles apagam tudo).');
}

Object.assign(process.env, {
  NODE_ENV: 'test', // faz a aplicação ignorar o .env
  DATABASE_URL: url,
  DB_SSL: 'false',
  DB_LOGGING: 'false',
  JWT_SECRET: 'segredo-usado-somente-nos-testes-automatizados',
  CORS_ORIGIN: 'https://site.teste',
  TRUST_PROXY: '1',
  CLIENT_IP_HEADER: 'cf-connecting-ip',
  JWT_EXPIRES_IN: '1h',
  ADMIN_EMAIL: 'admin@teste.com',
  ADMIN_PASSWORD: 'Admin@12345',
  ALERTA_EMAIL: 'alertas@teste.com',
});
