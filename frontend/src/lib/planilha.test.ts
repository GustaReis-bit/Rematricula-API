import { describe, expect, it } from 'vitest'
import { alunosDaPlanilha, lerCsv, modeloDePlanilha } from './planilha'

describe('lerCsv', () => {
  it('lê ";" com BOM e CRLF, como o Excel em português salva', () => {
    expect(lerCsv('﻿a;b\r\n1;2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('lê "," e aspas com separador, aspas e quebra de linha dentro', () => {
    expect(lerCsv('nome,obs\n"Silva, Ana","disse ""oi""\nduas linhas"')).toEqual([
      ['nome', 'obs'],
      ['Silva, Ana', 'disse "oi"\nduas linhas'],
    ])
  })

  it('ignora linhas em branco', () => {
    expect(lerCsv('a;b\n\n1;2\n;\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })
})

describe('alunosDaPlanilha', () => {
  it('aceita cabeçalhos com acento, maiúsculas e em qualquer ordem', () => {
    const r = alunosDaPlanilha('Curso;RA;E-mail;Nome Completo\nES; 2026001 ;ana@x.com;Ana Lima\n')
    expect(r).toEqual({ alunos: [{ nome: 'Ana Lima', email: 'ana@x.com', ra: '2026001', curso: 'ES' }] })
  })

  it('o modelo baixado é lido de volta', () => {
    const r = alunosDaPlanilha(modeloDePlanilha('CC'))
    expect('alunos' in r && r.alunos).toHaveLength(2)
    expect('alunos' in r && r.alunos[0]).toEqual({ nome: 'Maria Souza', email: 'maria.souza@exemplo.com', ra: '2026001', curso: 'CC' })
  })

  it('diz quais colunas faltam, e avisa planilha vazia', () => {
    expect(alunosDaPlanilha('nome;email\nAna;a@x.com')).toEqual({
      erro: 'Faltam colunas no cabeçalho: RA, curso. Use o modelo como base.',
    })
    expect(alunosDaPlanilha('')).toEqual({ erro: 'O arquivo está vazio.' })
    expect(alunosDaPlanilha('nome;email;ra;curso\n')).toEqual({ erro: 'A planilha só tem o cabeçalho, sem nenhum aluno.' })
  })
})
