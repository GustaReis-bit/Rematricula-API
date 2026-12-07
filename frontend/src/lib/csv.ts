import { data, horario, SITUACAO_LABEL } from './format'
import type { Matricula } from './types'

/**
 * Gera um CSV que o Excel em português abre direto, com acentos e colunas certos:
 * separador ";" (a vírgula é o separador decimal no Brasil), BOM UTF-8 e quebra de linha CRLF.
 */
export function gerarCsv(colunas: string[], linhas: (string | number)[][]): string {
  const conteudo = [colunas, ...linhas].map((linha) => linha.map(celula).join(';')).join('\r\n')
  return `﻿${conteudo}\r\n`
}

function celula(valor: string | number): string {
  let texto = String(valor)
  // Texto começando com = + - @ vira fórmula no Excel (CSV injection): o apóstrofo o mantém como texto
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`
  return /[";\r\n]/.test(texto) || texto !== texto.trim() ? `"${texto.replaceAll('"', '""')}"` : texto
}

/** Faz o navegador baixar o texto como arquivo .csv. */
export function baixarCsv(nomeArquivo: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  link.click()
  URL.revokeObjectURL(url)
}

/** Matrículas em CSV: uma linha por aluno e turma, ordenadas por disciplina e nome. */
export function csvDeMatriculas(matriculas: Matricula[]): string {
  const ordenadas = [...matriculas].sort(
    (a, b) =>
      a.turma.disciplina.codigo.localeCompare(b.turma.disciplina.codigo) ||
      (a.aluno?.usuario.nome ?? '').localeCompare(b.aluno?.usuario.nome ?? '', 'pt-BR'),
  )
  return gerarCsv(
    ['Aluno', 'E-mail', 'RA', 'Curso', 'Código', 'Disciplina', 'Professor', 'Horário', 'Período', 'Situação', 'Data da matrícula'],
    ordenadas.map((m) => [
      m.aluno?.usuario.nome ?? '',
      m.aluno?.usuario.email ?? '',
      m.aluno?.ra ?? '',
      m.aluno?.curso?.sigla ?? '',
      m.turma.disciplina.codigo,
      m.turma.disciplina.nome,
      m.turma.professor,
      horario(m.turma),
      m.turma.periodoLetivo,
      SITUACAO_LABEL[m.situacao],
      data(m.dataMatricula),
    ]),
  )
}

/** "MAT101 Cálculo I" → "mat101-calculo-i", para nomes de arquivo. */
export const paraNomeDeArquivo = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-|-$/g, '')
