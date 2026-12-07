import { describe, expect, it } from 'vitest'
import { temaEfetivo } from './tema'

describe('temaEfetivo', () => {
  it('sem escolha salva, segue o sistema', () => {
    expect(temaEfetivo(null, true)).toBe('escuro')
    expect(temaEfetivo(null, false)).toBe('claro')
  })

  it('a escolha da pessoa vale mais que o sistema', () => {
    expect(temaEfetivo('claro', true)).toBe('claro')
    expect(temaEfetivo('escuro', false)).toBe('escuro')
  })
})
