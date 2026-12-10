import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '../components/Logo'
import { useTituloDaPagina } from '../hooks/useTituloDaPagina'

/** Endereço que não existe: avisa em vez de levar a pessoa para outro lugar sem explicar. */
export function NaoEncontradoPage() {
  useTituloDaPagina('Página não encontrada')
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="rounded-full bg-slate-100 p-4">
        <SearchX className="size-8 text-slate-400" aria-hidden />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900">Página não encontrada</h1>
        <p className="max-w-sm text-sm text-slate-500">O endereço pode estar errado ou a página foi removida.</p>
      </div>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao início
      </Link>
    </main>
  )
}
