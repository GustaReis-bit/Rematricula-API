import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// Sem isso, o site publicado chamaria a API em localhost
if (process.env.VERCEL && !process.env.VITE_API_URL) {
  throw new Error('Defina VITE_API_URL (endereço da API no Render) nas variáveis de ambiente da Vercel.')
}

// A CSP do vercel.json só deixa o site falar com a API listada nela: se a API mudar de endereço, o build avisa
if (process.env.VERCEL) {
  const api = new URL(process.env.VITE_API_URL!).origin
  if (!readFileSync(new URL('./vercel.json', import.meta.url), 'utf8').includes(api)) {
    throw new Error(`Acrescente ${api} ao connect-src da Content-Security-Policy no frontend/vercel.json.`)
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
})
