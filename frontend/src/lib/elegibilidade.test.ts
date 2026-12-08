import { describe, expect, it } from 'vitest'
import { avaliarTurma } from './elegibilidade'
import type { Disciplina, Matricula, SituacaoMatricula, Turma } from './types'

const disciplina = (id: number): Disciplina => ({ id, codigo: `D${id}`, nome: `Disciplina ${id}`, cargaHoraria: 60 })

const turma = (id: number, dados: Partial<Turma> = {}): Turma => ({
  id,
  disciplina: disciplina(id),
  professor: 'Prof. Teste',
  diaSemana: 'SEGUNDA',
  horaInicio: '19:00',
  horaFim: '21:00',
  periodoLetivo: '2026.1',
  vagas: 40,
  vagasDisponiveis: 10,
  ...dados,
})

const matricula = (t: Turma, situacao: SituacaoMatricula): Matricula => ({
  id: t.id,
  turma: t,
  situacao,
  dataMatricula: '2026-01-01T00:00:00Z',
  atualizadoEm: '2026-01-01T00:00:00Z',
})

const ABERTA = { periodo: '2026.1', aberta: true }
const FECHADA = { periodo: '2026.1', aberta: false }
const outraHora = { diaSemana: 'SEXTA' } as const

describe('avaliarTurma', () => {
  it('turma livre fica disponível com a rematrícula aberta', () => {
    expect(avaliarTurma(turma(1), [], [], ABERTA).tipo).toBe('disponivel')
  })

  it('fica fechada fora da janela ou em outro período', () => {
    expect(avaliarTurma(turma(1), [], [], FECHADA).tipo).toBe('fechado')
    expect(avaliarTurma(turma(1, { periodoLetivo: '2025.2' }), [], [], ABERTA).tipo).toBe('fechado')
    expect(avaliarTurma(turma(1), [], [], { periodo: null, aberta: false }).tipo).toBe('fechado')
  })

  it('matriculado só pode cancelar com a janela aberta', () => {
    const t = turma(1)
    const m = [matricula(t, 'MATRICULADO')]
    expect(avaliarTurma(t, m, [], ABERTA)).toMatchObject({ tipo: 'matriculado', podeCancelar: true })
    expect(avaliarTurma(t, m, [], FECHADA)).toMatchObject({ tipo: 'matriculado', podeCancelar: false })
  })

  it('reconhece a mesma disciplina em outra turma', () => {
    const nova = turma(2, { disciplina: disciplina(1), ...outraHora })
    expect(avaliarTurma(nova, [matricula(turma(1), 'APROVADO')], [], ABERTA).tipo).toBe('aprovado')
    expect(avaliarTurma(nova, [matricula(turma(1), 'MATRICULADO')], [], ABERTA).tipo).toBe('cursando-outra')
    expect(avaliarTurma(nova, [matricula(turma(1), 'REPROVADO')], [], ABERTA).tipo).toBe('disponivel')
  })

  it('quem reprovou não volta para a mesma turma', () => {
    const t = turma(1)
    expect(avaliarTurma(t, [matricula(t, 'REPROVADO')], [], ABERTA).tipo).toBe('ja-cursou')
  })

  it('pré-requisito só conta quando aprovado', () => {
    const exige = [{ id: 99, disciplina: disciplina(2), requisito: disciplina(1) }]
    const alvo = turma(2, outraHora)
    const pendente = { tipo: 'prerequisito', pendentes: [{ codigo: 'D1' }] }
    expect(avaliarTurma(alvo, [], exige, ABERTA)).toMatchObject(pendente)
    expect(avaliarTurma(alvo, [matricula(turma(1), 'MATRICULADO')], exige, ABERTA)).toMatchObject(pendente)
    expect(avaliarTurma(alvo, [matricula(turma(1), 'APROVADO')], exige, ABERTA).tipo).toBe('disponivel')
  })

  it('turma lotada: oferece a lista de espera só durante a rematrícula', () => {
    const lotada = turma(1, { vagasDisponiveis: 0 })
    expect(avaliarTurma(lotada, [], [], ABERTA)).toEqual({ tipo: 'sem-vagas', podeEsperar: true })
    expect(avaliarTurma(lotada, [], [], FECHADA)).toEqual({ tipo: 'sem-vagas', podeEsperar: false })
  })

  it('turma lotada com choque de horário mostra o choque, que impede também a fila', () => {
    const lotada = turma(2, { vagasDisponiveis: 0 })
    expect(avaliarTurma(lotada, [matricula(turma(1), 'MATRICULADO')], [], ABERTA).tipo).toBe('choque')
  })

  it('quem está na fila vê a posição', () => {
    const lotada = turma(1, { vagasDisponiveis: 0 })
    const esperas = [{ id: 1, turma: lotada, criadoEm: '2026-01-01T00:00:00Z', posicao: 3 }]
    expect(avaliarTurma(lotada, [], [], ABERTA, esperas)).toEqual({ tipo: 'na-espera', posicao: 3 })
  })

  it.each([
    ['sobreposição', { horaInicio: '20:00', horaFim: '22:00' }, 'choque'],
    ['aula em seguida', { horaInicio: '21:00', horaFim: '22:00' }, 'disponivel'],
    ['outro dia', outraHora, 'disponivel'],
  ] as const)('horário: %s', (_, dados, esperado) => {
    expect(avaliarTurma(turma(2, dados), [matricula(turma(1), 'MATRICULADO')], [], ABERTA).tipo).toBe(esperado)
  })

  it('respeita a carga horária máxima do período, contando só o que está em curso nele', () => {
    const cursando = [
      matricula(turma(1, { diaSemana: 'SEGUNDA' }), 'MATRICULADO'),
      matricula(turma(2, { diaSemana: 'TERCA' }), 'MATRICULADO'),
      matricula(turma(3, { diaSemana: 'QUARTA' }), 'APROVADO'),
      matricula(turma(4, { diaSemana: 'QUINTA', periodoLetivo: '2025.2' }), 'MATRICULADO'),
    ]
    const alvo = turma(5, outraHora)
    expect(avaliarTurma(alvo, cursando, [], { ...ABERTA, cargaHorariaMaxima: 120 })).toEqual({
      tipo: 'limite',
      maximo: 120,
      cursando: 120,
    })
    expect(avaliarTurma(alvo, cursando, [], { ...ABERTA, cargaHorariaMaxima: 180 }).tipo).toBe('disponivel')
    expect(avaliarTurma(alvo, cursando, [], { ...ABERTA, cargaHorariaMaxima: null }).tipo).toBe('disponivel')
  })
})
