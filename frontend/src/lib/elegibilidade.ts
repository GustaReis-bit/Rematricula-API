import type { Disciplina, Matricula, PosicaoNaEspera, PreRequisito, Turma } from './types'

/**
 * Situação de uma turma para o aluno logado.
 * Espelha as regras do back-end (MatriculaService.matricular) só para orientar o aluno na tela;
 * a validação que vale é sempre a da API.
 */
export type StatusTurma =
  | { tipo: 'matriculado'; matricula: Matricula; podeCancelar: boolean }
  | { tipo: 'aprovado' }
  | { tipo: 'cursando-outra'; turma: Turma }
  | { tipo: 'ja-cursou' }
  | { tipo: 'prerequisito'; pendentes: Disciplina[] }
  | { tipo: 'sem-vagas'; podeEsperar: boolean }
  | { tipo: 'na-espera'; posicao: number }
  | { tipo: 'choque'; com: Turma }
  | { tipo: 'limite'; maximo: number; cursando: number }
  | { tipo: 'fechado' }
  | { tipo: 'disponivel' }

/** Período em que a rematrícula acontece e se ela está aberta agora. */
export interface JanelaRematricula {
  periodo: string | null
  aberta: boolean
  /** Carga horária máxima por aluno no período da rematrícula, em horas. null ou ausente = sem limite */
  cargaHorariaMaxima?: number | null
}

/** Horas que o aluno está cursando no período. */
export const horasCursando = (matriculas: Matricula[], periodoLetivo: string) =>
  matriculas
    .filter((m) => m.situacao === 'MATRICULADO' && m.turma.periodoLetivo === periodoLetivo)
    .reduce((soma, m) => soma + m.turma.disciplina.cargaHoraria, 0)

/** A rematrícula vale só para turmas do período atual, com a janela aberta. */
export const podeMexerNoPeriodo = (periodoLetivo: string, janela: JanelaRematricula) =>
  janela.aberta && janela.periodo === periodoLetivo

const sobrepoe = (a: Turma, b: Turma) =>
  a.periodoLetivo === b.periodoLetivo &&
  a.diaSemana === b.diaSemana &&
  a.horaInicio < b.horaFim &&
  b.horaInicio < a.horaFim

export function avaliarTurma(
  turma: Turma,
  matriculas: Matricula[],
  prerequisitos: PreRequisito[],
  janela: JanelaRematricula,
  esperas: PosicaoNaEspera[] = [],
): StatusTurma {
  const nestaTurma = matriculas.find((m) => m.turma.id === turma.id)
  if (nestaTurma?.situacao === 'MATRICULADO') {
    return { tipo: 'matriculado', matricula: nestaTurma, podeCancelar: podeMexerNoPeriodo(turma.periodoLetivo, janela) }
  }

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

  const naFila = esperas.find((e) => e.turma.id === turma.id)
  if (naFila) return { tipo: 'na-espera', posicao: naFila.posicao }

  const conflito = matriculas.find((m) => m.situacao === 'MATRICULADO' && sobrepoe(m.turma, turma))
  if (conflito) return { tipo: 'choque', com: conflito.turma }

  const maximo = janela.cargaHorariaMaxima
  if (maximo && turma.periodoLetivo === janela.periodo) {
    const cursando = horasCursando(matriculas, turma.periodoLetivo)
    if (cursando + turma.disciplina.cargaHoraria > maximo) return { tipo: 'limite', maximo, cursando }
  }

  // Lotada, mas o aluno cumpre o resto: pode entrar na fila (só durante a rematrícula)
  if ((turma.vagasDisponiveis ?? 0) <= 0) {
    return { tipo: 'sem-vagas', podeEsperar: podeMexerNoPeriodo(turma.periodoLetivo, janela) }
  }

  // Tudo certo com o aluno, mas fora da rematrícula (período passado, futuro ou janela fechada)
  if (!podeMexerNoPeriodo(turma.periodoLetivo, janela)) return { tipo: 'fechado' }

  return { tipo: 'disponivel' }
}
