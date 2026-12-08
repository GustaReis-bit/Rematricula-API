import { acordarApi, apiRespondeu } from './acordar'

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000').replace(/\/+$/, '')
const TOKEN_KEY = 'rematricula.token'
/** Um pouco acima do tempo limite de conexão ao banco na API (10s), para a API responder primeiro. */
const TEMPO_LIMITE_MS = 15_000

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Erro vindo da API, já com a mensagem pronta para mostrar ao usuário. */
export class ApiError extends Error {
  status: number
  /** Corpo da resposta de erro, para quem precisa de mais que a mensagem (ex.: os erros por linha da importação) */
  corpo?: unknown

  constructor(status: number, message: string, corpo?: unknown) {
    super(message)
    this.status = status
    this.corpo = corpo
  }
}

let onUnauthorized: ((mensagem: string) => void) | null = null

/** Chamado quando a API responde 401 com um token salvo (sessão expirada ou senha trocada). */
export function setUnauthorizedHandler(handler: (mensagem: string) => void) {
  onUnauthorized = handler
}

/** Publicada, a API pode estar dormindo. Na sua máquina, se ela não responde é porque não está rodando. */
export const esperarApi = () => (import.meta.env.PROD ? acordarApi(API_URL) : Promise.resolve(true))

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export async function api<T>(path: string, options: { method?: Method; body?: unknown } = {}): Promise<T> {
  // Mesmo se a verificação falhar (ex.: bloqueada por uma extensão), tenta o pedido: o erro dele é o que importa
  await esperarApi()

  const token = tokenStorage.get()

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    })
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'TimeoutError') {
      throw new ApiError(0, 'A API demorou demais para responder. Verifique sua conexão com a internet e tente novamente.')
    }
    throw new ApiError(
      0,
      import.meta.env.PROD
        ? 'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.'
        : 'Não foi possível conectar à API. Verifique se o back-end está rodando.',
    )
  }
  apiRespondeu()

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const raw = data?.message
    const message = Array.isArray(raw) ? raw.join('; ') : (raw ?? `Erro ${response.status}`)
    if (response.status === 401 && token && path !== '/auth/login') onUnauthorized?.(message)
    throw new ApiError(response.status, message, data)
  }

  return data as T
}
