import { defineConfig, devices } from '@playwright/test'
import { API, PRONTO, SITE } from './portas.mjs'

const CI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './testes',
  // Os testes mudam o mesmo banco (matrículas da Maria): rodam um de cada vez, na ordem
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: 0,
  timeout: 30_000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: SITE,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'] } },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testMatch: /celular|acessibilidade/ },
  ],
  webServer: [
    {
      // Banco do zero + migrations + API + dados de demonstração
      command: 'node iniciar-api.mjs',
      url: PRONTO,
      timeout: 180_000,
      reuseExistingServer: false,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // O site como vai para a Vercel: build de produção, apontando para a API dos testes
      command: `npm run build && npx vite preview --host 127.0.0.1 --port ${new URL(SITE).port} --strictPort`,
      cwd: '../frontend',
      url: SITE,
      env: { VITE_API_URL: API },
      timeout: 180_000,
      reuseExistingServer: false,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
})
