import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Sem isso, o site publicado chamaria a API em localhost
if (process.env.VERCEL && !process.env.VITE_API_URL) {
  throw new Error('Defina VITE_API_URL (endereço da API no Render) nas variáveis de ambiente da Vercel.')
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
})
