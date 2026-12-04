import { toast } from 'sonner'

/** No plano gratuito do Render, a API dorme após 15 min sem uso e leva cerca de 1 min para voltar. */
const DORME_APOS_MS = 10 * 60_000
const DESISTIR_APOS_MS = 90_000
const TENTATIVA_MS = 20_000
const INTERVALO_MS = 2_000
const AVISAR_APOS_MS = 3_000

let ultimaResposta = 0
let emAndamento: Promise<boolean> | null = null

/** Chamado a cada resposta da API: enquanto houver uso, ela não dorme. */
export function apiRespondeu() {
  ultimaResposta = Date.now()
}

/**
 * Espera a API estar no ar. A rota é /status, e não /health, porque o escudo do Brave bloqueia `onrender.com/health`.
 * Devolve false se ela não responder a tempo. Chamadas simultâneas esperam juntas. */
export function acordarApi(apiUrl: string): Promise<boolean> {
  if (Date.now() - ultimaResposta < DORME_APOS_MS) return Promise.resolve(true)
  emAndamento ??= esperar(apiUrl).finally(() => {
    emAndamento = null
  })
  return emAndamento
}

async function esperar(apiUrl: string) {
  const limite = Date.now() + DESISTIR_APOS_MS
  let aviso: string | number | undefined
  const avisar = setTimeout(() => {
    aviso = toast.loading('Iniciando o servidor. Isso pode levar cerca de 1 minuto.', { duration: Infinity })
  }, AVISAR_APOS_MS)

  try {
    while (Date.now() < limite) {
      if (!navigator.onLine) return false
      const ok = await fetch(`${apiUrl}/status`, { signal: AbortSignal.timeout(TENTATIVA_MS) }).then(
        (r) => r.ok,
        () => false,
      )
      if (ok) {
        apiRespondeu()
        return true
      }
      await new Promise((resolve) => setTimeout(resolve, INTERVALO_MS))
    }
    return false
  } finally {
    clearTimeout(avisar)
    if (aviso !== undefined) toast.dismiss(aviso)
  }
}
