import { describe, expect, it } from 'vitest'
import { montarComprovante, periodoPadrao, periodosComMatricula } from './comprovante'
import type { DiaSemana, Matricula } from './types'

let proximoId = 1
const matricula = (periodoLetivo: string, diaSemana: DiaSemana, horaInicio: string, cargaHoraria = 60): Matricula => {
  const id = proximoId++
  return {
    id,
    turma: {
      id,
      disciplina: { id, codigo: `D${id}`, nome: `Disciplina ${id}`, cargaHoraria },
      professor: 'Prof. Teste',
      diaSemana,
      horaInicio,
      horaFim: '23:00',
      periodoLetivo,
      vagas: 40,
    },
    situacao: 'MATRICULADO',
    dataMatricula: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
  }
}

describe('comprovante', () => {
  it('lista os períodos com matrícula, do mais recente ao mais antigo, sem repetir', () => {
    const lista = [matricula('2025.2', 'SEGUNDA', '19:00'), matricula('2026.1', 'TERCA', '19:00'), matricula('2025.2', 'QUARTA', '19:00')]
    expect(periodosComMatricula(lista)).toEqual(['2026.1', '2025.2'])
  })

  it('abre no período atual quando o aluno tem matrícula nele', () => {
    const lista = [matricula('2025.2', 'SEGUNDA', '19:00'), matricula('2026.1', 'TERCA', '19:00')]
    expect(periodoPadrao(lista, '2026.1')).toBe('2026.1')
  })

  it('senão, abre no período mais recente com matrícula', () => {
    const lista = [matricula('2025.1', 'SEGUNDA', '19:00'), matricula('2025.2', 'TERCA', '19:00')]
    expect(periodoPadrao(lista, '2026.1')).toBe('2025.2')
    expect(periodoPadrao(lista, null)).toBe('2025.2')
    expect(periodoPadrao([], '2026.1')).toBeNull()
  })

  it('mostra só o período escolhido, na ordem da semana, com a carga total', () => {
    const sexta = matricula('2026.1', 'SEXTA', '19:00', 80)
    const segundaTarde = matricula('2026.1', 'SEGUNDA', '21:00', 40)
    const segundaCedo = matricula('2026.1', 'SEGUNDA', '19:00', 60)
    const outroPeriodo = matricula('2025.2', 'SEGUNDA', '08:00')

    const { itens, cargaTotal } = montarComprovante([sexta, segundaTarde, outroPeriodo, segundaCedo], '2026.1')
    expect(itens).toEqual([segundaCedo, segundaTarde, sexta])
    expect(cargaTotal).toBe(180)
  })
})
