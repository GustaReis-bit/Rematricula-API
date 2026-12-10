import { expect, test } from '@playwright/test'
import { entrarComo, MARIA } from './apoio'

test('no celular, o menu do aluno mostra só ícones, mas os links continuam com nome', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no celular')
  await entrarComo(page, MARIA)
  await page.goto('/aluno/rematricula')
  const menu = page.getByRole('navigation', { name: 'Menu do aluno' })
  await expect(menu.getByRole('link', { name: 'Histórico' })).toBeVisible()
  // O texto fica escondido (1 px, "sr-only"), mas o leitor de tela continua lendo
  const largura = await menu.getByText('Histórico').evaluate((el) => el.getBoundingClientRect().width)
  expect(largura).toBeLessThanOrEqual(1)
  await menu.getByRole('link', { name: 'Histórico' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Histórico' })).toBeVisible()
})
