import { DIAS, ordenarPeriodos } from './format'
import type { Matricula } from './types'

/** Períodos em que o aluno tem matrícula, do mais recente para o mais antigo. */
export const periodosComMatricula = (matriculas: Matricula[]) =>
  ordenarPeriodos(matriculas.map((m) => m.turma.periodoLetivo))

/**
 * Período que o comprovante mostra quando a URL não diz qual:
 * o da rematrícula atual, se o aluno tiver matrícula nele; senão, o mais recente.
 */
export function periodoPadrao(matriculas: Matricula[], periodoAtual: string | null): string | null {
  const periodos = periodosComMatricula(matriculas)
  if (periodoAtual && periodos.includes(periodoAtual)) return periodoAtual
  return periodos[0] ?? null
}

/** Disciplinas do período na ordem da semana (dia e horário) e a carga horária total. */
export function montarComprovante(matriculas: Matricula[], periodo: string) {
  const itens = matriculas
    .filter((m) => m.turma.periodoLetivo === periodo)
    .sort(
      (a, b) =>
        DIAS.indexOf(a.turma.diaSemana) - DIAS.indexOf(b.turma.diaSemana) ||
        a.turma.horaInicio.localeCompare(b.turma.horaInicio) ||
        a.turma.disciplina.codigo.localeCompare(b.turma.disciplina.codigo),
    )
  const cargaTotal = itens.reduce((soma, m) => soma + m.turma.disciplina.cargaHoraria, 0)
  return { itens, cargaTotal }
}
