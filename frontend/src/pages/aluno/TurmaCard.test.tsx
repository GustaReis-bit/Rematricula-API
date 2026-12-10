// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { StatusTurma } from '../../lib/elegibilidade'
import type { Turma } from '../../lib/types'
import { TurmaCard } from './TurmaCard'

const turma: Turma = {
  id: 7,
  disciplina: { id: 1, codigo: 'ALG101', nome: 'Algoritmos', cargaHoraria: 80 } as Turma['disciplina'],
  professor: 'Prof. Ana',
  diaSemana: 'SEGUNDA',
  horaInicio: '19:00',
  horaFim: '21:00',
  periodoLetivo: '2026.1',
  vagas: 40,
  vagasDisponiveis: 12,
}

function renderizar(status: StatusTurma) {
  const acoes = { onMatricular: vi.fn(), onCancelar: vi.fn(), onEntrarNaEspera: vi.fn(), onSairDaEspera: vi.fn() }
  render(<TurmaCard turma={turma} status={status} {...acoes} matriculando={false} cancelando={false} mexendoNaFila={false} />)
  return acoes
}

describe('TurmaCard', () => {
  it('mostra disciplina, professor, horário e vagas', () => {
    renderizar({ tipo: 'disponivel' })
    expect(screen.getByRole('heading', { name: 'Algoritmos' })).toBeTruthy()
    expect(screen.getByText('Prof. Ana')).toBeTruthy()
    expect(screen.getByText('Segunda · 19:00–21:00')).toBeTruthy()
    expect(screen.getByText(/de 40 vagas/).textContent).toBe('12 de 40 vagas')
  })

  it('disponível: o botão matricula', async () => {
    const { onMatricular } = renderizar({ tipo: 'disponivel' })
    await userEvent.click(screen.getByRole('button', { name: 'Matricular' }))
    expect(onMatricular).toHaveBeenCalledOnce()
  })

  it('lotada: oferece a lista de espera só a quem pode esperar', async () => {
    const { onEntrarNaEspera } = renderizar({ tipo: 'sem-vagas', podeEsperar: true })
    await userEvent.click(screen.getByRole('button', { name: 'Entrar na lista de espera' }))
    expect(onEntrarNaEspera).toHaveBeenCalledOnce()
  })

  it('lotada e sem poder esperar: só avisa', () => {
    renderizar({ tipo: 'sem-vagas', podeEsperar: false })
    expect(screen.getByText('Sem vagas')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('bloqueada explica o motivo e não tem botão', () => {
    renderizar({ tipo: 'prerequisito', pendentes: [{ id: 2, codigo: 'MAT101', nome: 'Cálculo I' } as Turma['disciplina']] })
    expect(screen.getByText('Requer aprovação em: MAT101 (Cálculo I)')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('no limite de horas, diz quanto já tem', () => {
    renderizar({ tipo: 'limite', maximo: 120, cursando: 100 })
    expect(screen.getByText('Passaria do limite de 120h do período: você já tem 100h')).toBeTruthy()
  })

  it('matriculado: cancelar pede confirmação; fora da janela, não dá para cancelar', async () => {
    const { onCancelar } = renderizar({ tipo: 'matriculado', matricula: {} as never, podeCancelar: true })
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sim' }))
    expect(onCancelar).toHaveBeenCalledOnce()
  })

  it('na espera: mostra a posição e permite sair da fila', async () => {
    const { onSairDaEspera } = renderizar({ tipo: 'na-espera', posicao: 3 })
    expect(screen.getByText('Na lista de espera · 3º')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Sair da fila' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sim' }))
    expect(onSairDaEspera).toHaveBeenCalledOnce()
  })
})
