import { Toaster } from 'sonner'
import { useTema } from '../lib/tema'

/** Avisos (toasts) no mesmo tema da página. */
export function Avisos() {
  const tema = useTema()
  return <Toaster position="top-right" richColors closeButton theme={tema === 'escuro' ? 'dark' : 'light'} />
}
