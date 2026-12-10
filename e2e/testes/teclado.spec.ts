import { expect, test } from '@playwright/test'
import { ADMIN, entrarComo } from './apoio'

test('dá para usar o painel só com o teclado', async ({ page }) => {
  await entrarComo(page, ADMIN)
  await page.goto('/admin/cursos')
  await expect(page.getByRole('heading', { level: 1, name: 'Cursos' })).toBeVisible()

  // 1º Tab: pular para o conteúdo; Enter + Tab: primeiro botão da página
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Novo curso' })).toBeFocused()

  // Janela: o foco fica dentro, e o Esc devolve o foco ao botão
  await page.keyboard.press('Enter')
  const janela = page.getByRole('dialog', { name: 'Novo curso' })
  await expect(janela.getByLabel('Nome')).toBeFocused()
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(await janela.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(janela).toBeHidden()
  await expect(page.getByRole('button', { name: 'Novo curso' })).toBeFocused()

  // Trocar de página pelo menu leva o foco ao conteúdo novo
  await page.getByRole('link', { name: 'Turmas' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Turmas' })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page).toHaveTitle('Turmas · Rematrícula')
})
