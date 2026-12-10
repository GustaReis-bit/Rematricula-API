import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ADMIN, entrarComo, MARIA } from './apoio'

// Verificação automática do axe (WCAG 2.1 AA + boas práticas) em todas as telas, nos dois temas.
// Roda no computador e no celular (ver projects no playwright.config.ts).
const TELAS: [string | null, string[]][] = [
  [null, ['/login', '/esqueci-senha', '/redefinir-senha?token=x', '/nao-existe']],
  [MARIA, ['/aluno/rematricula', '/aluno/historico', '/aluno/perfil', '/aluno/comprovante?periodo=2025.2']],
  [
    ADMIN,
    ['/admin', '/admin/periodos', '/admin/cursos', '/admin/disciplinas', '/admin/turmas', '/admin/turmas/1', '/admin/alunos', '/admin/alunos/1', '/admin/administradores', '/admin/atividades', '/admin/perfil'],
  ],
]

for (const tema of ['claro', 'escuro'] as const) {
  for (const [email, rotas] of TELAS) {
    for (const rota of rotas) {
      test(`${tema} ${rota}`, async ({ page }) => {
        if (email) await entrarComo(page, email, tema)
        else await page.addInitScript((t) => localStorage.setItem('tema', t), tema)
        await page.goto(rota)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByText('Carregando...')).toHaveCount(0) // nada mais carregando

        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 80)).join(' | ')}`)).toEqual([])
      })
    }
  }
}

test('janela aberta também passa', async ({ page }) => {
  await entrarComo(page, ADMIN)
  await page.goto('/admin/cursos')
  await page.getByRole('button', { name: 'Novo curso' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})
