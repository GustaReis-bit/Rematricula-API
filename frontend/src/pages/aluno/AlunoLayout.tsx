import { History, LogOut, NotebookPen, UserRound } from 'lucide-react'
import { NavLink } from 'react-router'
import { AreaDoConteudo, PularParaConteudo } from '../../components/AreaDoConteudo'
import { BotaoTema } from '../../components/BotaoTema'
import { Logo } from '../../components/Logo'
import { Button } from '../../components/ui'
import { useAlunoLogado } from '../../hooks/useAluno'
import { useAuth } from '../../lib/auth-context'
import { cx } from '../../lib/cx'

const LINKS = [
  { to: '/aluno/rematricula', rotulo: 'Rematrícula', icone: NotebookPen },
  { to: '/aluno/historico', rotulo: 'Histórico', icone: History },
  { to: '/aluno/perfil', rotulo: 'Meu perfil', icone: UserRound },
]

export function AlunoLayout() {
  const { user, logout } = useAuth()
  const { data: aluno } = useAlunoLogado()

  return (
    <div className="min-h-screen">
      <PularParaConteudo />
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-superficie/90 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Menu do aluno" className="flex gap-1">
            {LINKS.map(({ to, rotulo, icone: Icone }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                <Icone className="size-4" aria-hidden />
                {/* No celular só o ícone aparece, mas o leitor de tela continua lendo o nome */}
                <span className="sr-only sm:not-sr-only">{rotulo}</span>
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{user?.nome}</p>
              {aluno && (
                <p className="text-xs text-slate-500">
                  RA {aluno.ra} · {aluno.curso.sigla}
                </p>
              )}
            </div>
            <BotaoTema />
            <Button variante="ghost" tamanho="sm" icone={LogOut} onClick={logout} title="Sair">
              <span className="sr-only sm:not-sr-only">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <AreaDoConteudo className="mx-auto max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:p-0" />
    </div>
  )
}
