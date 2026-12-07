import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  aberto: boolean
  titulo: string
  descricao?: string
  onFechar: () => void
  children: ReactNode
  largura?: 'md' | 'lg'
}

/** Janela sobreposta para formulários. Fecha com Esc ou clicando fora. */
export function Modal({ aberto, titulo, descricao, onFechar, children, largura = 'md' }: Props) {
  const painel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    document.addEventListener('keydown', aoTeclar)
    // Foca o primeiro campo ao abrir
    painel.current?.querySelector<HTMLElement>('input, select, textarea')?.focus()
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 dark:bg-black/60 pt-[10vh]" onMouseDown={onFechar}>
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full ${largura === 'lg' ? 'max-w-2xl' : 'max-w-lg'} rounded-xl bg-superficie shadow-xl ring-1 ring-slate-200`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="modal-titulo" className="font-semibold text-slate-900">
              {titulo}
            </h2>
            {descricao && <p className="mt-0.5 text-sm text-slate-500">{descricao}</p>}
          </div>
          <button onClick={onFechar} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Fechar">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
