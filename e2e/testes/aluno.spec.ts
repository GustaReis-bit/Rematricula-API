import { expect, test } from '@playwright/test'
import { cartao, entrarComo, MARIA } from './apoio'

test.beforeEach(async ({ page }) => {
  await entrarComo(page, MARIA)
  await page.goto('/aluno/rematricula')
  await expect(cartao(page, 'BD101')).toBeVisible()
})

test('matricular cria choque de horário com a turma no mesmo horário; cancelar desfaz', async ({ page }) => {
  const bd = cartao(page, 'BD101')
  const web = cartao(page, 'WEB101')
  await expect(web.getByRole('button', { name: 'Matricular' })).toBeVisible()

  await bd.getByRole('button', { name: 'Matricular' }).click()
  await expect(bd.getByText('Matriculado')).toBeVisible()
  await expect(web.getByText('Choque de horário')).toBeVisible()
  await expect(web.getByText(/Conflita com BD101/)).toBeVisible()
  await expect(page.getByRole('complementary')).toContainText('BD101')

  // O histórico mostra a matrícula em curso
  await page.getByRole('link', { name: 'Histórico' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Histórico' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('Banco de Dados')

  await page.getByRole('link', { name: 'Rematrícula' }).click()
  await bd.getByRole('button', { name: 'Cancelar' }).click()
  await bd.getByRole('button', { name: 'Sim' }).click()
  await expect(bd.getByRole('button', { name: 'Matricular' })).toBeVisible()
  await expect(web.getByRole('button', { name: 'Matricular' })).toBeVisible()
})

test('turma lotada: entra na lista de espera e sai dela', async ({ page }) => {
  const poo = cartao(page, 'POO101')
  await expect(poo.getByText('Sem vagas')).toBeVisible()

  await poo.getByRole('button', { name: 'Entrar na lista de espera' }).click()
  await expect(poo.getByText('Na lista de espera · 1º')).toBeVisible()

  await poo.getByRole('button', { name: 'Sair da fila' }).click()
  await poo.getByRole('button', { name: 'Sim' }).click()
  await expect(poo.getByRole('button', { name: 'Entrar na lista de espera' })).toBeVisible()
})

test('disciplinas bloqueadas explicam o motivo', async ({ page }) => {
  await expect(cartao(page, 'ES201').getByText('Requer aprovação em: ALG102 (Estruturas de Dados)')).toBeVisible()
  await expect(cartao(page, 'ALG101').getByText('Já aprovado')).toBeVisible()
})

test('o comprovante abre pronto para imprimir', async ({ page }) => {
  await page.goto('/aluno/comprovante?periodo=2025.2')
  await expect(page.getByRole('heading', { level: 1, name: 'Comprovante de matrícula' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('Algoritmos e Programação')
  await expect(page).toHaveTitle(/Comprovante de matrícula 2025.2/)
})
