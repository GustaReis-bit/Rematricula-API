/**
 * Ativa o Row Level Security (RLS) nas tabelas do projeto no Supabase.
 *
 * O Supabase expõe o schema `public` pela API REST dele. Com RLS ativo e sem políticas,
 * os papéis públicos (anon/authenticated) não acessam nenhuma linha. A nossa API continua
 * funcionando porque conecta como `postgres`, dono das tabelas.
 *
 * Uso: npm run db:rls   (pode rodar mais de uma vez; rode de novo se criar tabelas novas)
 */
import { readFileSync } from 'node:fs'
import pg from 'pg'

const TABELAS = ['usuarios', 'alunos', 'cursos', 'disciplinas', 'pre_requisitos', 'turmas', 'matriculas', 'periodos_letivos']

function lerDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  const env = readFileSync(new URL('../.env', import.meta.url), 'utf8')
  const url = env.match(/^\s*DATABASE_URL\s*=\s*"?([^"\r\n]*)"?/m)?.[1].trim()
  if (!url) throw new Error('DATABASE_URL não encontrada no backend/.env')
  return url
}

const client = new pg.Client({
  connectionString: lerDatabaseUrl(),
  ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
  connectionTimeoutMillis: 15_000,
})

try {
  await client.connect()

  await client.query('BEGIN')
  await client.query("SET LOCAL lock_timeout = '10s'")
  for (const tabela of TABELAS) await client.query(`ALTER TABLE public.${tabela} ENABLE ROW LEVEL SECURITY`)
  await client.query('COMMIT')

  const { rows } = await client.query(
    `SELECT c.relname AS tabela, c.relrowsecurity AS rls,
            (SELECT count(*)::int FROM pg_policy p WHERE p.polrelid = c.oid) AS politicas
       FROM pg_class c
      WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')
      ORDER BY 1`,
  )
  console.table(rows)
  const abertas = rows.filter((r) => !r.rls).map((r) => r.tabela)
  if (abertas.length > 0) throw new Error(`Tabelas ainda sem RLS: ${abertas.join(', ')}. Inclua-as em TABELAS.`)

  // Prova: conta as linhas visíveis para o papel público (não altera nada)
  const temAnon = (await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'anon'")).rowCount > 0
  if (temAnon) {
    for (const tabela of TABELAS) {
      const total = (await client.query(`SELECT count(*)::int AS n FROM public.${tabela}`)).rows[0].n
      await client.query('BEGIN')
      await client.query('SET LOCAL ROLE anon')
      const visiveis = (await client.query(`SELECT count(*)::int AS n FROM public.${tabela}`)).rows[0].n
      await client.query('ROLLBACK')
      console.log(`${tabela.padEnd(17)} a API vê ${total} linha(s) · o público vê ${visiveis}`)
      if (visiveis > 0) throw new Error(`O papel anon ainda enxerga linhas em ${tabela}`)
    }
  }
  console.log('✅ RLS ativo em todas as tabelas.')
} catch (erro) {
  console.error('❌', erro.message)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
