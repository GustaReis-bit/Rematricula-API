/**
 * Popula a API com dados de demonstração (curso, disciplinas, pré-requisitos, turmas e alunos).
 *
 * Uso (com a API rodando):  npm run seed:demo
 * Lê ADMIN_EMAIL / ADMIN_PASSWORD do backend/.env. URL da API: variável API_URL (padrão http://localhost:3000).
 *
 * Tudo é feito pelos endpoints da API, então as regras de negócio são respeitadas.
 * Se os dados já existirem, só garante que haja um período de rematrícula aberto (2026.1).
 */
import { readFileSync } from 'node:fs'

const API = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`
const SENHA_ALUNOS = 'Aluno@12345'

function lerEnv() {
  try {
    return Object.fromEntries(
      readFileSync(new URL('../.env', import.meta.url), 'utf8')
        .split(/\r?\n/)
        .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/))
        .filter(Boolean)
        .map((m) => [m[1], m[2]]),
    )
  } catch {
    return {}
  }
}
const env = { ...lerEnv(), ...process.env }

async function req(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(data?.message ?? data)}`)
  return data
}

const DIA = 24 * 60 * 60 * 1000
const iso = (d) => new Date(d).toISOString()
const JANELA_2025_2 = { inicioRematricula: '2025-07-01T00:00:00-03:00', fimRematricula: '2025-07-31T23:59:59-03:00' }
const janelaAberta = (dias) => ({ inicioRematricula: iso(Date.now() - DIA), fimRematricula: iso(Date.now() + dias * DIA) })

/** Cria o período se não existir; se existir, aplica as alterações. */
async function definirPeriodo(token, codigo, dados) {
  const existentes = await req('GET', '/periodos', { token })
  if (existentes.some((p) => p.codigo === codigo)) {
    return req('PATCH', `/periodos/${codigo}`, { token, body: dados })
  }
  return req('POST', '/periodos', { token, body: { codigo, ...dados } })
}

/** Para dados já existentes: garante 2025.2 (encerrado) e 2026.1 como atual e aberto, sem mexer no que já estiver configurado. */
async function garantirPeriodos(token) {
  const existentes = await req('GET', '/periodos', { token })
  if (!existentes.some((p) => p.codigo === '2025.2')) await definirPeriodo(token, '2025.2', JANELA_2025_2)
  const atual = existentes.find((p) => p.atual)
  if (!atual) {
    await definirPeriodo(token, '2026.1', { ...janelaAberta(60), atual: true })
    console.log('✅ Período 2026.1 definido como atual, com a rematrícula aberta pelos próximos 60 dias.')
  } else {
    console.log(`ℹ️  Período atual já configurado: ${atual.codigo} (rematrícula ${atual.rematriculaAberta ? 'aberta' : 'fechada'}).`)
  }
}

const login = async (email, senha) => (await req('POST', '/auth/login', { body: { email, senha } })).access_token

async function main() {
  try {
    await fetch(API + '/docs-json')
  } catch {
    throw new Error(`API não está respondendo em ${API}. Rode "npm run dev" antes.`)
  }

  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD)

  const cursos = await req('GET', '/cursos', { token: admin })
  if (cursos.some((c) => c.sigla === 'ES')) {
    console.log('ℹ️  Dados de demonstração já existem (curso ES encontrado).')
    await garantirPeriodos(admin)
    return
  }

  console.log('→ Curso')
  const es = await req('POST', '/cursos', { token: admin, body: { nome: 'Engenharia de Software', sigla: 'ES' } })

  console.log('→ Disciplinas')
  const disc = {}
  for (const [codigo, nome, cargaHoraria] of [
    ['ALG101', 'Algoritmos e Programação', 80],
    ['MAT101', 'Cálculo I', 60],
    ['FIS101', 'Física I', 60],
    ['ALG102', 'Estruturas de Dados', 80],
    ['MAT102', 'Cálculo II', 60],
    ['BD101', 'Banco de Dados', 60],
    ['WEB101', 'Desenvolvimento Web', 60],
    ['ES201', 'Engenharia de Requisitos', 40],
    ['POO101', 'Programação Orientada a Objetos', 80],
  ]) {
    disc[codigo] = await req('POST', '/disciplinas', { token: admin, body: { codigo, nome, cargaHoraria, cursoId: es.id } })
  }

  console.log('→ Pré-requisitos')
  for (const [d, r] of [
    ['ALG102', 'ALG101'],
    ['MAT102', 'MAT101'],
    ['BD101', 'ALG101'],
    ['WEB101', 'ALG101'],
    ['POO101', 'ALG101'],
    ['ES201', 'ALG102'],
  ]) {
    await req('POST', '/prerequisitos', { token: admin, body: { disciplinaId: disc[d].id, requisitoId: disc[r].id } })
  }

  console.log('→ Turmas')
  const turma = (codigo, periodoLetivo, diaSemana, horaInicio, horaFim, professor, vagas = 40) =>
    req('POST', '/turmas', {
      token: admin,
      body: { disciplinaId: disc[codigo].id, professor, diaSemana, horaInicio, horaFim, periodoLetivo, vagas },
    })

  // 2025.2 — semestre passado (histórico)
  const t2025 = {
    ALG101: await turma('ALG101', '2025.2', 'SEGUNDA', '19:00', '21:00', 'Prof. Ana Lima'),
    MAT101: await turma('MAT101', '2025.2', 'TERCA', '19:00', '21:00', 'Prof. Carlos Souza'),
    FIS101: await turma('FIS101', '2025.2', 'QUARTA', '19:00', '21:00', 'Prof. Beatriz Rocha'),
  }
  // 2026.1 — rematrícula aberta
  await turma('ALG102', '2026.1', 'SEGUNDA', '19:00', '21:00', 'Prof. Ana Lima', 35)
  await turma('MAT102', '2026.1', 'TERCA', '19:00', '21:00', 'Prof. Carlos Souza', 40)
  await turma('BD101', '2026.1', 'QUARTA', '19:00', '21:00', 'Prof. Daniel Alves', 30)
  await turma('WEB101', '2026.1', 'QUARTA', '20:00', '22:00', 'Prof. Elisa Martins', 30) // choca com BD101
  await turma('FIS101', '2026.1', 'QUINTA', '19:00', '21:00', 'Prof. Beatriz Rocha', 40)
  const poo = await turma('POO101', '2026.1', 'SEXTA', '19:00', '21:00', 'Prof. Fábio Nunes', 1) // 1 vaga
  await turma('ES201', '2026.1', 'SABADO', '08:00', '12:00', 'Prof. Gabriela Pires', 25) // exige ALG102
  await turma('ALG101', '2026.1', 'QUINTA', '08:00', '10:00', 'Prof. Ana Lima', 40)

  console.log('→ Alunos')
  const alunos = [
    { nome: 'Maria Souza', email: 'maria@aluno.com', ra: '2025001' },
    { nome: 'João Pereira', email: 'joao@aluno.com', ra: '2025002' },
  ]
  for (const a of alunos) {
    await req('POST', '/alunos', { token: admin, body: { ...a, senha: SENHA_ALUNOS, cursoId: es.id } })
  }

  console.log('→ Histórico de 2025.2')
  // A rematrícula só aceita turmas do período atual e aberto: abre 2025.2 temporariamente
  await definirPeriodo(admin, '2025.2', { ...janelaAberta(1), atual: true })
  const historico = [
    ['maria@aluno.com', 'ALG101', 'APROVADO'],
    ['maria@aluno.com', 'MAT101', 'APROVADO'],
    ['maria@aluno.com', 'FIS101', 'REPROVADO'],
    ['joao@aluno.com', 'ALG101', 'APROVADO'],
  ]
  const tokens = {}
  for (const [email, codigo, situacao] of historico) {
    tokens[email] ??= await login(email, SENHA_ALUNOS)
    const m = await req('POST', '/matriculas', { token: tokens[email], body: { turmaId: t2025[codigo].id } })
    await req('PATCH', `/matriculas/${m.id}/situacao`, { token: admin, body: { situacao } })
  }

  console.log('→ Períodos: encerra 2025.2 e abre a rematrícula de 2026.1')
  await definirPeriodo(admin, '2026.1', { ...janelaAberta(60), atual: true }) // desmarca 2025.2
  await definirPeriodo(admin, '2025.2', JANELA_2025_2)

  // João ocupa a única vaga de POO101 → para a Maria aparece "Sem vagas"
  await req('POST', '/matriculas', { token: tokens['joao@aluno.com'], body: { turmaId: poo.id } })

  console.log(`
✅ Dados de demonstração criados!

   Alunos (senha: ${SENHA_ALUNOS})
   • maria@aluno.com — aprovada em ALG101 e MAT101, reprovada em FIS101
   • joao@aluno.com  — aprovado em ALG101, já matriculado em POO101

   Rematrícula de 2026.1 aberta pelos próximos 60 dias. Para a Maria:
   • ALG102, MAT102, BD101, WEB101, FIS101 → disponíveis (BD101 x WEB101 chocam no horário)
   • POO101 → sem vagas · ES201 → pré-requisito pendente (ALG102) · ALG101 → já aprovada
`)
}

main().catch((e) => {
  console.error('❌', e.message)
  process.exit(1)
})
