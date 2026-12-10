import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { cx } from '../lib/cx'
import { Carregando } from './ui'

/** Primeiro item da página para quem navega pelo teclado: pula o menu e vai direto ao conteúdo. */
export function PularParaConteudo() {
  return (
    <a
      href="#conteudo"
      className="sr-only rounded-lg bg-brand-700 text-sm font-medium text-white shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:px-4 focus:py-2"
    >
      Pular para o conteúdo
    </a>
  )
}

/**
 * O <main> das áreas logadas. A página aberta carrega sob demanda (o menu fica na tela enquanto isso)
 * e, ao trocar de página pelo menu, o foco vai para o conteúdo novo: o leitor de tela anuncia a página
 * e o próximo Tab começa nela, não no menu de novo.
 */
export function AreaDoConteudo({ className, children }: { className?: string; children?: ReactNode }) {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  // Compara com a página anterior (e não com "primeira vez"): ao abrir o site, o foco fica onde o navegador põe
  const anterior = useRef(pathname)

  useEffect(() => {
    if (anterior.current === pathname) return
    anterior.current = pathname
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <main ref={main} id="conteudo" tabIndex={-1} className={cx('outline-none', className)}>
      {children}
      <Suspense fallback={<Carregando />}>
        <Outlet />
      </Suspense>
    </main>
  )
}
