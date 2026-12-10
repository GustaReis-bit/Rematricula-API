import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import './index.css'
import { ApiError, esperarApi } from './lib/api'
import { AuthProvider } from './lib/AuthProvider'
import { Avisos } from './components/Avisos'
import { LimiteDeErro } from './components/LimiteDeErro'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Não insiste em erros que não vão mudar sozinhos (401, 403, 404...)
      retry: (tentativas, erro) => !(erro instanceof ApiError && erro.status >= 400 && erro.status < 500) && tentativas < 2,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
})

// Depois de um deploy, os arquivos antigos das páginas deixam de existir. Quem estava com o site aberto
// recarrega uma vez para pegar a versão nova; se mesmo assim falhar, o erro aparece normalmente.
window.addEventListener('vite:preloadError', (evento) => {
  if (sessionStorage.getItem('recarregou-versao-nova')) return
  sessionStorage.setItem('recarregou-versao-nova', '1')
  evento.preventDefault()
  window.location.reload()
})
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('recarregou-versao-nova'), 10_000))

// Começa a acordar a API já na abertura do site, enquanto a pessoa digita a senha
void esperarApi()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LimiteDeErro>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <App />
            <Avisos />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </LimiteDeErro>
  </StrictMode>,
)
