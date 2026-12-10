import { CalendarCheck, ListChecks, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { BotaoTema } from './BotaoTema'
import { Logo } from './Logo'
import { useTituloDaPagina } from '../hooks/useTituloDaPagina'

const DESTAQUES = [
  { icone: ListChecks, texto: 'Veja as turmas abertas do seu curso e as vagas em tempo real' },
  { icone: ShieldCheck, texto: 'Pré-requisitos e choques de horário verificados automaticamente' },
  { icone: CalendarCheck, texto: 'Monte sua grade e acompanhe seu histórico' },
]

/** Moldura das telas de quem ainda não entrou: login, "esqueci minha senha" e "criar senha nova". */
export function TelaDeEntrada({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: ReactNode }) {
  useTituloDaPagina(titulo)
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel institucional */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-brand-800 to-brand-900 p-12 lg:flex">
        <Logo claro />
        <div className="space-y-8">
          <p className="text-4xl font-semibold leading-tight text-white">
            Sua rematrícula,
            <br />
            sem fila e sem surpresa.
          </p>
          <ul className="space-y-4">
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-start gap-3 text-brand-100">
                <Icone className="mt-0.5 size-5 shrink-0 text-brand-300" aria-hidden />
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-brand-300">Projeto acadêmico · NestJS + React</p>
      </aside>

      <main className="relative flex items-center justify-center px-6 py-12">
        <div className="absolute right-4 top-4">
          <BotaoTema />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">{titulo}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

export const classeCampoEntrada =
  'mt-1.5 block w-full rounded-lg border-0 px-3 py-2 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-600'

/** Mensagem de erro dos formulários de entrada, anunciada pelo leitor de tela. */
export function ErroDeEntrada({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
      {children}
    </p>
  )
}
