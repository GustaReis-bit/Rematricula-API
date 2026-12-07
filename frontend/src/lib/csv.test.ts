import { describe, expect, it } from 'vitest'
import { csvDeMatriculas, gerarCsv, paraNomeDeArquivo } from './csv'
import type { Matricula } from './types'

const semBom = (csv: string) => csv.replace(/^﻿/, '')

describe('gerarCsv', () => {
  it('usa ponto e vírgula, CRLF e começa com BOM para o Excel reconhecer os acentos', () => {
    const csv = gerarCsv(['Nome', 'Nota'], [['João', 9.5]])
    expect(csv.startsWith('﻿')).toBe(true)
    expect(semBom(csv)).toBe('Nome;Nota\r\nJoão;9.5\r\n')
  })

  it('põe entre aspas o que tem ; aspas ou quebra de linha', () => {
    const csv = semBom(gerarCsv(['A'], [['Silva; Souza'], ['Diz "oi"'], ['linha\nnova'], [' espaço ']]))
    expect(csv.split('\r\n').slice(1, 5)).toEqual(['"Silva; Souza"', '"Diz ""oi"""', '"linha\nnova"', '" espaço "'])
  })

  it('não deixa texto virar fórmula no Excel', () => {
    const csv = semBom(gerarCsv(['A'], [['=HYPERLINK("x")'], ['+1'], ['-2'], ['@soma'], ['Ana']]))
    expect(csv.split('\r\n').slice(1, 6)).toEqual(["\"'=HYPERLINK(\"\"x\"\")\"", "'+1", "'-2", "'@soma", 'Ana'])
  })
})

describe('csvDeMatriculas', () => {
  const matricula = (nome: string, codigo: string): Matricula => ({
    id: 1,
    aluno: {
      id: 1,
      ra: 'RA1',
      usuario: { id: 1, nome, email: `${nome.toLowerCase()}@x.com`, role: 'aluno', criadoEm: '' },
      curso: { id: 1, nome: 'Sistemas', sigla: 'SI' },
    },
    turma: {
      id: 1,
      disciplina: { id: 1, codigo, nome: `Disciplina ${codigo}`, cargaHoraria: 60 },
      professor: 'Prof. X',
      diaSemana: 'SEGUNDA',
      horaInicio: '19:00',
      horaFim: '21:00',
      periodoLetivo: '2026.1',
      vagas: 40,
    },
    situacao: 'APROVADO',
    dataMatricula: '2026-02-10T12:00:00Z',
    atualizadoEm: '',
  })

  it('uma linha por matrícula, por disciplina e depois por nome', () => {
    const linhas = semBom(csvDeMatriculas([matricula('Zeca', 'B1'), matricula('Ana', 'B1'), matricula('Bia', 'A1')])).trim().split('\r\n')
    expect(linhas[0]).toBe('Aluno;E-mail;RA;Curso;Código;Disciplina;Professor;Horário;Período;Situação;Data da matrícula')
    expect(linhas.slice(1).map((l) => l.split(';')[0])).toEqual(['Bia', 'Ana', 'Zeca'])
    expect(linhas[1]).toContain(';SI;A1;Disciplina A1;Prof. X;Segunda · 19:00–21:00;2026.1;Aprovado;')
  })
})

describe('paraNomeDeArquivo', () => {
  it('tira acentos e espaços', () => {
    expect(paraNomeDeArquivo('MAT101 Cálculo I · 2026.1')).toBe('mat101-calculo-i-2026.1')
  })
})
