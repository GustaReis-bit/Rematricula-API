import { gerarCsv } from './csv'

/**
 * Lê um CSV como o Excel e o Google Planilhas salvam: separador ";" ou ",", aspas, quebra de linha
 * dentro de aspas, BOM no início e linhas CRLF. Devolve as linhas não vazias.
 */
export function lerCsv(texto: string): string[][] {
  const conteudo = texto.replace(/^﻿/, '')
  const primeiraLinha = conteudo.split(/\r?\n/, 1)[0] ?? ''
  const separador = (primeiraLinha.match(/;/g)?.length ?? 0) >= (primeiraLinha.match(/,/g)?.length ?? 0) ? ';' : ','

  const linhas: string[][] = []
  let linha: string[] = []
  let celula = ''
  let entreAspas = false
  for (let i = 0; i < conteudo.length; i++) {
    const c = conteudo[i]
    if (entreAspas) {
      if (c === '"' && conteudo[i + 1] === '"') {
        celula += '"'
        i++
      } else if (c === '"') entreAspas = false
      else celula += c
    } else if (c === '"') entreAspas = true
    else if (c === separador) {
      linha.push(celula)
      celula = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && conteudo[i + 1] === '\n') i++
      linha.push(celula)
      linhas.push(linha)
      linha = []
      celula = ''
    } else celula += c
  }
  if (celula !== '' || linha.length > 0) {
    linha.push(celula)
    linhas.push(linha)
  }
  return linhas.filter((l) => l.some((c) => c.trim() !== ''))
}

export interface LinhaAluno {
  nome: string
  email: string
  ra: string
  curso: string
}

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

/** Nomes aceitos para cada coluna, já sem acento, espaço ou hífen. */
const COLUNAS: Record<keyof LinhaAluno, string[]> = {
  nome: ['nome', 'aluno', 'nomecompleto'],
  email: ['email'],
  ra: ['ra', 'registroacademico', 'matricula'],
  curso: ['curso', 'sigla', 'siglacurso', 'sigladocurso'],
}

/** Converte a planilha em alunos. A primeira linha é o cabeçalho; a ordem das colunas não importa. */
export function alunosDaPlanilha(texto: string): { alunos: LinhaAluno[] } | { erro: string } {
  const [cabecalho, ...linhas] = lerCsv(texto)
  if (!cabecalho) return { erro: 'O arquivo está vazio.' }

  const nomes = cabecalho.map(semAcento)
  const posicao = {} as Record<keyof LinhaAluno, number>
  const faltando: string[] = []
  for (const [campo, aceitos] of Object.entries(COLUNAS) as [keyof LinhaAluno, string[]][]) {
    posicao[campo] = nomes.findIndex((n) => aceitos.includes(n))
    if (posicao[campo] === -1) faltando.push(campo === 'email' ? 'e-mail' : campo === 'ra' ? 'RA' : campo)
  }
  if (faltando.length > 0) {
    return { erro: `Faltam colunas no cabeçalho: ${faltando.join(', ')}. Use o modelo como base.` }
  }
  if (linhas.length === 0) return { erro: 'A planilha só tem o cabeçalho, sem nenhum aluno.' }

  return {
    alunos: linhas.map((l) => ({
      nome: (l[posicao.nome] ?? '').trim(),
      email: (l[posicao.email] ?? '').trim(),
      ra: (l[posicao.ra] ?? '').trim(),
      curso: (l[posicao.curso] ?? '').trim(),
    })),
  }
}

/** Planilha de exemplo para o admin preencher. */
export const modeloDePlanilha = (sigla = 'ES') =>
  gerarCsv(
    ['Nome', 'E-mail', 'RA', 'Curso'],
    [
      ['Maria Souza', 'maria.souza@exemplo.com', '2026001', sigla],
      ['João Pereira', 'joao.pereira@exemplo.com', '2026002', sigla],
    ],
  )
