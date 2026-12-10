/**
 * Prepara e sobe a API para os testes ponta a ponta (o Playwright chama este script sozinho):
 *   1. recria do zero um banco local descartável (nome terminado em "_e2e");
 *   2. compila a API e aplica as migrations, como em produção;
 *   3. sobe a API e cadastra os dados de demonstração (scripts/seed-demo.mjs) pelos endpoints;
 *   4. só então responde "pronto" na porta PRONTO, que é o que o Playwright espera.
 *
 * O banco é APAGADO a cada execução. Por isso só aceita banco local com nome terminado em "_e2e":
 * a DATABASE_URL do backend/.env (produção) nunca é lida, porque NODE_ENV=test faz a API ignorar o .env.
 */
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import pg from 'pg'
import { API, BANCO, PRONTO, SITE } from './portas.mjs'

const { hostname, pathname, search } = new URL(BANCO)
if (!['localhost', '127.0.0.1'].includes(hostname) || !pathname.endsWith('_e2e') || search) {
  throw new Error('Os testes e2e só rodam em banco local com nome terminado em "_e2e" (eles apagam tudo).')
}

const backend = new URL('../backend/', import.meta.url).pathname
const ambiente = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: BANCO,
  DB_SSL: 'false',
  DB_LOGGING: 'false',
  PORT: String(new URL(API).port),
  JWT_SECRET: 'segredo-usado-somente-nos-testes-e2e',
  CORS_ORIGIN: SITE,
  ADMIN_EMAIL: 'admin@rematricula.com',
  ADMIN_PASSWORD: 'Admin@12345',
  API_URL: API,
}

// 1. Banco do zero
const nome = pathname.slice(1)
const servidor = new pg.Client({ connectionString: BANCO.replace(pathname, '/postgres'), connectionTimeoutMillis: 5000 })
try {
  await servidor.connect()
} catch {
  throw new Error('Banco de teste fora do ar. Suba com: npm run test:db (na raiz ou em backend/)')
}
await servidor.query(`DROP DATABASE IF EXISTS "${nome}" WITH (FORCE)`)
await servidor.query(`CREATE DATABASE "${nome}"`)
await servidor.end()

// 2. Compila e migra
const npx = (args) => execFileSync('npx', args, { cwd: backend, env: ambiente, stdio: 'inherit' })
execFileSync('npm', ['run', 'build'], { cwd: backend, env: ambiente, stdio: 'inherit' })
npx(['typeorm', 'migration:run', '-d', 'dist/database/data-source.js'])

// 3. Sobe a API e cadastra os dados de demonstração
const api = spawn('node', ['dist/main.js'], { cwd: backend, env: ambiente, stdio: 'inherit' })
const encerrar = () => {
  api.kill()
  process.exit()
}
process.on('SIGTERM', encerrar)
process.on('SIGINT', encerrar)
api.on('exit', (codigo) => process.exit(codigo ?? 1))

for (let i = 0; ; i++) {
  if (await fetch(`${API}/status`).then((r) => r.ok, () => false)) break
  if (i > 60) throw new Error('A API não subiu em 30 s')
  await new Promise((r) => setTimeout(r, 500))
}
execFileSync('node', ['scripts/seed-demo.mjs'], { cwd: backend, env: ambiente, stdio: 'inherit' })

// 4. Pronto
createServer((_, res) => res.end('pronto')).listen(Number(new URL(PRONTO).port), '127.0.0.1')
