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

/** "2026-02-10T23:59:59Z" → "10/02/2026 às 20:59" (horário local) */
export const dataHora = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

/** ISO → valor de <input type="datetime-local"> no fuso local ("2026-02-10T23:59") */
export const paraInputDataHora = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Valor de <input type="datetime-local"> (fuso local) → ISO */
export const deInputDataHora = (valor: string) => new Date(valor).toISOString()

/** "2026.1" → "1º semestre de 2026" */
export const periodoExtenso = (periodo: string) => {
  const [ano, semestre] = periodo.split('.')
  return `${semestre}º semestre de ${ano}`
}

/** Ordena períodos do mais recente para o mais antigo. */
export const ordenarPeriodos = (periodos: string[]) => [...new Set(periodos)].sort((a, b) => b.localeCompare(a))
