import { describe, expect, it } from 'vitest'
import { faixaDaPagina, lerPagina } from './paginacao'

describe('faixaDaPagina', () => {
  it('mostra o intervalo e o total', () => {
    expect(faixaDaPagina({ pagina: 1, porPagina: 20, total: 57, itens: Array(20) })).toBe('1–20 de 57')
    expect(faixaDaPagina({ pagina: 3, porPagina: 20, total: 57, itens: Array(17) })).toBe('41–57 de 57')
  })

  it('página vazia', () => {
    expect(faixaDaPagina({ pagina: 9, porPagina: 20, total: 57, itens: [] })).toBe('0 de 57')
  })
})

describe('lerPagina', () => {
  it('aceita só inteiros a partir de 1', () => {
    expect(lerPagina('3')).toBe(3)
    for (const v of [null, '', '0', '-2', '1.5', 'abc']) expect(lerPagina(v)).toBe(1)
  })
})
