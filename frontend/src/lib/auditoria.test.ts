import { describe, expect, it } from 'vitest'
import { camposEnviados, descrever, type RegistroDeAuditoria } from './auditoria'

const registro = (metodo: string, rota: string, detalhes: RegistroDeAuditoria['detalhes'] = {}) => ({ metodo, rota, detalhes })

describe('descrever', () => {
  it('cadastro mostra código e nome do que foi criado', () => {
    expect(descrever(registro('POST', '/cursos', { resultado: { id: 3, sigla: 'ESW', nome: 'Engenharia de Software' } }))).toEqual({
      acao: 'Cadastrou o curso',
      alvo: 'ESW · Engenharia de Software',
    })
  })

  it('resultado lançado mostra aluno, disciplina e situação', () => {
    const r = registro('PATCH', '/matriculas/:id/situacao', {
      parametros: { id: '42' },
      resultado: { id: 42, aluno: 'Maria Souza', disciplina: 'ALG101', situacao: 'APROVADO' },
    })
    expect(descrever(r)).toEqual({ acao: 'Lançou o resultado da matrícula', alvo: 'Maria Souza · ALG101 · Aprovado' })
  })

  it('matrícula feita pelo próprio aluno não repete o nome dele nem a situação', () => {
    const r = { ...registro('POST', '/matriculas', { resultado: { id: 1, aluno: 'Ana', disciplina: 'POO101', situacao: 'MATRICULADO' } }), usuarioNome: 'Ana' }
    expect(descrever(r)).toEqual({ acao: 'Matriculou-se em', alvo: 'POO101' })
  })

  it('aluno cadastrado aparece pelo nome, não pelo RA', () => {
    expect(descrever(registro('POST', '/alunos', { resultado: { id: 1, ra: 'RA1', aluno: 'Ana' } })).alvo).toBe('Ana')
  })

  it('importação mostra quantos alunos entraram', () => {
    expect(descrever(registro('POST', '/alunos/importar', { resultado: { importados: 1 } })).alvo).toBe('1 aluno')
    expect(descrever(registro('POST', '/alunos/importar', { resultado: { importados: 30 } })).alvo).toBe('30 alunos')
  })

  it('exclusão, sem resposta, usa o identificador da rota', () => {
    expect(descrever(registro('DELETE', '/cursos/:id', { parametros: { id: '7' } }))).toEqual({ acao: 'Excluiu o curso', alvo: 'nº 7' })
    expect(descrever(registro('DELETE', '/periodos/:codigo', { parametros: { codigo: '2025.2' } })).alvo).toBe('2025.2')
    expect(descrever(registro('POST', '/lista-espera', { dados: { turmaId: 5 } })).alvo).toBe('nº 5')
  })

  it('rota desconhecida aparece como veio, sem quebrar', () => {
    expect(descrever(registro('PUT', '/nova/:id'))).toEqual({ acao: 'PUT /nova/:id', alvo: '' })
  })
})

describe('camposEnviados', () => {
  it('lista os campos como texto', () => {
    expect(camposEnviados({ nome: 'Ana', cursoId: 2, atual: true, fim: null, horarios: [1, 2] })).toEqual([
      ['nome', 'Ana'],
      ['cursoId', '2'],
      ['atual', 'true'],
      ['fim', 'vazio'],
      ['horarios', '[1,2]'],
    ])
    expect(camposEnviados(undefined)).toEqual([])
  })
})
