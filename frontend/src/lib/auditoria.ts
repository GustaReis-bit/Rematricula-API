import { SITUACAO_LABEL } from './format'
import type { Role, SituacaoMatricula } from './types'

/** Uma alteração registrada pela API (GET /auditoria). */
export interface RegistroDeAuditoria {
  id: number
  criadoEm: string
  usuarioId: number
  usuarioNome: string
  usuarioEmail: string
  perfil: Role
  metodo: string
  /** Rota com os parâmetros no lugar dos valores, ex.: "/matriculas/:id/situacao". */
  rota: string
  caminho: string
  status: number
  ip: string | null
  detalhes: {
    parametros?: Record<string, string>
    dados?: Record<string, unknown>
    resultado?: Record<string, string | number>
  }
}

/** Áreas do filtro, na mesma ordem e com os mesmos valores aceitos pela API. */
export const AREAS = {
  matriculas: 'Matrículas',
  'lista-espera': 'Lista de espera',
  turmas: 'Turmas',
  alunos: 'Alunos',
  disciplinas: 'Disciplinas',
  prerequisitos: 'Pré-requisitos',
  cursos: 'Cursos',
  periodos: 'Períodos',
  admins: 'Administradores',
  auth: 'Senha',
} as const

export type Area = keyof typeof AREAS

const ACOES: Record<string, string> = {
  'POST /cursos': 'Cadastrou o curso',
  'PATCH /cursos/:id': 'Editou o curso',
  'DELETE /cursos/:id': 'Excluiu o curso',
  'POST /disciplinas': 'Cadastrou a disciplina',
  'PATCH /disciplinas/:id': 'Editou a disciplina',
  'DELETE /disciplinas/:id': 'Excluiu a disciplina',
  'POST /prerequisitos': 'Cadastrou um pré-requisito',
  'DELETE /prerequisitos/:id': 'Excluiu um pré-requisito',
  'POST /turmas': 'Abriu a turma',
  'PATCH /turmas/:id': 'Editou a turma',
  'DELETE /turmas/:id': 'Excluiu a turma',
  'POST /periodos': 'Cadastrou o período',
  'PATCH /periodos/:codigo': 'Editou o período',
  'DELETE /periodos/:codigo': 'Excluiu o período',
  'POST /alunos': 'Cadastrou o aluno',
  'POST /alunos/importar': 'Importou alunos de uma planilha',
  'PATCH /alunos/:id': 'Editou o aluno',
  'DELETE /alunos/:id': 'Excluiu o aluno',
  'POST /admins': 'Cadastrou o administrador',
  'DELETE /admins/:id': 'Excluiu o administrador',
  'POST /matriculas': 'Matriculou-se em',
  'PATCH /matriculas/:id/situacao': 'Lançou o resultado da matrícula',
  'DELETE /matriculas/:id': 'Cancelou a matrícula',
  'POST /lista-espera': 'Entrou na lista de espera da turma',
  'DELETE /lista-espera/:turmaId': 'Saiu da lista de espera da turma',
  'PATCH /auth/senha': 'Trocou a própria senha',
}

/**
 * Frase para a tela: o que foi feito e em quê.
 * Ex.: "Lançou o resultado da matrícula" + "Maria Souza · ALG101 · Aprovado".
 */
export function descrever(
  r: Pick<RegistroDeAuditoria, 'metodo' | 'rota' | 'detalhes'> & Partial<Pick<RegistroDeAuditoria, 'usuarioNome'>>,
): { acao: string; alvo: string } {
  const acao = ACOES[`${r.metodo} ${r.rota}`] ?? `${r.metodo} ${r.rota}`
  const res = r.detalhes.resultado ?? {}
  const partes: string[] = []

  // Quem fez já aparece ao lado: o aluno que se matriculou não precisa ser repetido
  if (res.aluno && res.aluno !== r.usuarioNome) partes.push(String(res.aluno))
  if (res.disciplina) partes.push(String(res.disciplina))
  const codigo = res.codigo ?? res.sigla
  if (res.nome && !res.aluno) partes.push(codigo ? `${codigo} · ${res.nome}` : String(res.nome))
  else if (codigo) partes.push(String(codigo))
  // A situação só diz algo novo quando é ela que muda (nova matrícula é sempre "Cursando")
  if (res.situacao && r.rota.endsWith('/situacao')) partes.push(SITUACAO_LABEL[res.situacao as SituacaoMatricula] ?? String(res.situacao))
  if (res.importados !== undefined) partes.push(`${res.importados} ${res.importados === 1 ? 'aluno' : 'alunos'}`)

  // Exclusões não devolvem nada: o que resta é o identificador na rota
  if (partes.length === 0) {
    const p = r.detalhes.parametros ?? {}
    const id = p.codigo ?? p.id ?? p.turmaId ?? r.detalhes.dados?.turmaId ?? res.id
    if (id !== undefined) partes.push(p.codigo ? String(id) : `nº ${id}`)
  }
  return { acao, alvo: partes.join(' · ') }
}

/** Dados enviados, como linhas "campo: valor" (o registro já vem sem senhas). */
export function camposEnviados(dados: Record<string, unknown> | undefined): [string, string][] {
  if (!dados) return []
  return Object.entries(dados).map(([campo, valor]) => [
    campo,
    valor === null ? 'vazio' : typeof valor === 'object' ? JSON.stringify(valor) : String(valor),
  ])
}
