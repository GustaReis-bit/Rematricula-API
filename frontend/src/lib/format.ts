import type { DiaSemana, SituacaoMatricula, Turma } from './types'

export const DIAS: DiaSemana[] = ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO']

export const DIA_LABEL: Record<DiaSemana, string> = {
  SEGUNDA: 'Segunda',
  TERCA: 'Terça',
  QUARTA: 'Quarta',
  QUINTA: 'Quinta',
  SEXTA: 'Sexta',
  SABADO: 'Sábado',
}

export const DIA_CURTO: Record<DiaSemana, string> = {
  SEGUNDA: 'Seg',
  TERCA: 'Ter',
  QUARTA: 'Qua',
  QUINTA: 'Qui',
  SEXTA: 'Sex',
  SABADO: 'Sáb',
}

export const SITUACAO_LABEL: Record<SituacaoMatricula, string> = {
  MATRICULADO: 'Cursando',
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
}

export const horario = (t: Pick<Turma, 'diaSemana' | 'horaInicio' | 'horaFim'>) =>
  `${DIA_LABEL[t.diaSemana]} · ${t.horaInicio}–${t.horaFim}`

export const data = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** "2026.1" → "1º semestre de 2026" */
export const periodoExtenso = (periodo: string) => {
  const [ano, semestre] = periodo.split('.')
  return `${semestre}º semestre de ${ano}`
}

/** Ordena períodos do mais recente para o mais antigo. */
export const ordenarPeriodos = (periodos: string[]) => [...new Set(periodos)].sort((a, b) => b.localeCompare(a))
