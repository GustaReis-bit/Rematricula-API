import { expect, test } from '@playwright/test'
import { ADMIN, MARIA } from './apoio'

test('aluno entra pela tela de login e cai na rematrícula', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('E-mail').fill(MARIA)
  await page.getByLabel('Senha').fill('Aluno@12345')
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page).toHaveURL(/\/aluno\/rematricula$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Rematrícula' })).toBeVisible()
  await expect(page).toHaveTitle('Rematrícula · Rematrícula')
})

test('admin entra e cai no painel', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(ADMIN)
  await page.getByLabel('Senha').fill('Admin@12345')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('navigation', { name: 'Menu do painel' })).toBeVisible()
})

test('senha errada mostra o erro e continua no login', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill('ninguem@aluno.com')
  await page.getByLabel('Senha').fill('errada123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toContainText(/incorret|inválid/i)
  await expect(page).toHaveURL(/\/login$/)
})

test('sem login, as áreas protegidas levam ao login; endereço inexistente mostra a página 404', async ({ page }) => {
  await page.goto('/admin/alunos')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
})
