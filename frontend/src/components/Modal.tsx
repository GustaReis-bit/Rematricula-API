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

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Janela sobreposta para formulários. Fecha com Esc ou clicando fora. */
export function Modal({ aberto, titulo, descricao, onFechar, children, largura = 'md' }: Props) {
  const painel = useRef<HTMLDivElement>(null)

  // onFechar costuma ser uma função nova a cada render: guardada aqui, não reinicia o efeito abaixo
  const fechar = useRef(onFechar)
  useEffect(() => {
    fechar.current = onFechar
  })

  useEffect(() => {
    if (!aberto) return
    const quemAbriu = document.activeElement as HTMLElement | null
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar.current()
      if (e.key === 'Tab') prenderFoco(e)
    }
    document.addEventListener('keydown', aoTeclar)
    // Foca o primeiro campo ao abrir (ou o próprio painel, se não houver campo)
    const campo = painel.current?.querySelector<HTMLElement>('input, select, textarea')
    ;(campo ?? painel.current)?.focus()
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      // Ao fechar, o foco volta para o botão que abriu a janela
      quemAbriu?.focus?.()
    }
  }, [aberto])

  /** Tab no último item volta ao primeiro (e Shift+Tab no primeiro vai ao último): o foco não sai da janela. */
  function prenderFoco(e: KeyboardEvent) {
    const focaveis = [...(painel.current?.querySelectorAll<HTMLElement>(FOCAVEIS) ?? [])].filter((el) => el.checkVisibility?.() ?? true)
    if (focaveis.length === 0) return
    const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]]
    const dentro = painel.current?.contains(document.activeElement)
    if (e.shiftKey && (document.activeElement === primeiro || !dentro)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  if (!aberto) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 dark:bg-black/60 pt-[10vh]" onMouseDown={onFechar}>
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full outline-none ${largura === 'lg' ? 'max-w-2xl' : 'max-w-lg'} rounded-xl bg-superficie shadow-xl ring-1 ring-slate-200`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="modal-titulo" className="font-semibold text-slate-900">
              {titulo}
            </h2>
            {descricao && <p className="mt-0.5 text-sm text-slate-500">{descricao}</p>}
          </div>
          <button onClick={onFechar} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Fechar">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
