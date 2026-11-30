import type { Disciplina, Matricula, PreRequisito, Turma } from './types'

/**
 * Situação de uma turma para o aluno logado.
 * Espelha as regras do back-end (MatriculaService.matricular) só para orientar o aluno na tela;
 * a validação que vale é sempre a da API.
 */
export type StatusTurma =
  | { tipo: 'matriculado'; matricula: Matricula }
  | { tipo: 'aprovado' }
  | { tipo: 'cursando-outra'; turma: Turma }
  | { tipo: 'ja-cursou' }
  | { tipo: 'prerequisito'; pendentes: Disciplina[] }
  | { tipo: 'sem-vagas' }
  | { tipo: 'choque'; com: Turma }
  | { tipo: 'disponivel' }

const sobrepoe = (a: Turma, b: Turma) =>
  a.periodoLetivo === b.periodoLetivo &&
  a.diaSemana === b.diaSemana &&
  a.horaInicio < b.horaFim &&
  b.horaInicio < a.horaFim

export function avaliarTurma(turma: Turma, matriculas: Matricula[], prerequisitos: PreRequisito[]): StatusTurma {
  const nestaTurma = matriculas.find((m) => m.turma.id === turma.id)
  if (nestaTurma?.situacao === 'MATRICULADO') return { tipo: 'matriculado', matricula: nestaTurma }

  const mesmaDisciplina = matriculas.filter((m) => m.turma.disciplina.id === turma.disciplina.id)
  if (mesmaDisciplina.some((m) => m.situacao === 'APROVADO')) return { tipo: 'aprovado' }

  const cursando = mesmaDisciplina.find((m) => m.situacao === 'MATRICULADO')
  if (cursando) return { tipo: 'cursando-outra', turma: cursando.turma }

  if (nestaTurma) return { tipo: 'ja-cursou' }

  const aprovadas = new Set(matriculas.filter((m) => m.situacao === 'APROVADO').map((m) => m.turma.disciplina.id))
  const pendentes = prerequisitos
    .filter((p) => p.disciplina.id === turma.disciplina.id && !aprovadas.has(p.requisito.id))
    .map((p) => p.requisito)
  if (pendentes.length > 0) return { tipo: 'prerequisito', pendentes }

  if ((turma.vagasDisponiveis ?? 0) <= 0) return { tipo: 'sem-vagas' }

  const conflito = matriculas.find((m) => m.situacao === 'MATRICULADO' && sobrepoe(m.turma, turma))
  if (conflito) return { tipo: 'choque', com: conflito.turma }

  return { tipo: 'disponivel' }
}
