import { expect, test } from '@playwright/test'
import { ADMIN, entrarComo } from './apoio'

test.beforeEach(async ({ page }) => {
  await entrarComo(page, ADMIN)
})

test('cadastra um curso pela janela e ele aparece na lista e nas atividades', async ({ page }) => {
  const sigla = `T${Date.now() % 100000}`
  await page.goto('/admin/cursos')
  await page.getByRole('button', { name: 'Novo curso' }).click()

  const janela = page.getByRole('dialog', { name: 'Novo curso' })
  await janela.getByLabel('Nome').fill('Curso de Teste E2E')
  await janela.getByLabel('Sigla').fill(sigla)
  await janela.getByRole('button', { name: 'Salvar' }).click()

  await expect(janela).toBeHidden()
  await expect(page.getByRole('cell', { name: sigla })).toBeVisible()

  await page.getByRole('link', { name: 'Atividades' }).click()
  await expect(page.getByRole('row').filter({ hasText: `Cadastrou o curso ${sigla} · Curso de Teste E2E` })).toBeVisible()
})

test('erro de validação aparece dentro da janela', async ({ page }) => {
  await page.goto('/admin/cursos')
  await page.getByRole('button', { name: 'Novo curso' }).click()
  const janela = page.getByRole('dialog', { name: 'Novo curso' })
  await janela.getByLabel('Nome').fill('Engenharia de Software')
  await janela.getByLabel('Sigla').fill('ES') // já existe
  await janela.getByRole('button', { name: 'Salvar' }).click()
  await expect(janela.getByRole('alert')).toBeVisible()
  await expect(janela).toBeVisible()
})

test('busca de alunos filtra a lista e fica no endereço', async ({ page }) => {
  await page.goto('/admin/alunos')
  await expect(page.getByRole('row')).toHaveCount(3) // cabeçalho + Maria + João
  await page.getByRole('textbox', { name: 'Buscar por nome, e-mail ou RA' }).fill('joao')
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page).toHaveURL(/busca=joao/)
  await expect(page.getByRole('cell', { name: /João Pereira/ })).toBeVisible()
})
