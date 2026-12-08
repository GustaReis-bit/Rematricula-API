import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const ler = (arquivo: string) => readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8')

describe('cabeçalhos de segurança do site (vercel.json)', () => {
  const cabecalhos: { key: string; value: string }[] = JSON.parse(ler('vercel.json')).headers[0].headers
  const csp = cabecalhos.find((c) => c.key === 'Content-Security-Policy')!.value

  it('a CSP libera o script do tema do index.html (mudou o script? atualize o hash no vercel.json)', () => {
    const scripts = [...ler('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    expect(scripts).toHaveLength(1)
    const hash = createHash('sha256').update(scripts[0]).digest('base64')
    expect(csp).toContain(`'sha256-${hash}'`)
  })

  it('a CSP deixa o site falar com a API publicada e proíbe abrir o site dentro de outro', () => {
    expect(csp).toContain('connect-src')
    expect(csp).toContain('https://rematricula-api.onrender.com')
    expect(csp).toContain("frame-ancestors 'none'")
  })
})
