import { expect, type Page } from '@playwright/test'
import { API } from '../portas.mjs'

export const MARIA = 'maria@aluno.com'
export const ADMIN = 'admin@rematricula.com'
const SENHAS: Record<string, string> = { [MARIA]: 'Aluno@12345', [ADMIN]: 'Admin@12345' }

/** Entra direto pelo token da API, sem passar pela tela de login (que tem o próprio teste). */
export async function entrarComo(page: Page, email: string, tema: 'claro' | 'escuro' = 'claro') {
  const r = await page.request.post(`${API}/auth/login`, { data: { email, senha: SENHAS[email] } })
  expect(r.ok()).toBe(true)
  const { access_token } = await r.json()
  await page.addInitScript(
    ([token, tema]) => {
      localStorage.setItem('rematricula.token', token)
      localStorage.setItem('tema', tema)
    },
    [access_token, tema],
  )
}

/** Cartão de uma turma na tela de rematrícula, pelo código da disciplina. */
export const cartao = (page: Page, codigo: string) =>
  page.locator('div.rounded-xl', { has: page.getByText(codigo, { exact: true }) }).filter({ has: page.getByRole('heading', { level: 3 }) })
