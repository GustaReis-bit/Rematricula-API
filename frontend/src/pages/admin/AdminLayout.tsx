import { BookOpen, CalendarRange, History, GraduationCap, LayoutDashboard, Library, LogOut, ShieldCheck, UserRound, Users } from 'lucide-react'
import { NavLink } from 'react-router'
import { AreaDoConteudo, PularParaConteudo } from '../../components/AreaDoConteudo'
import { BotaoTema } from '../../components/BotaoTema'
import { Logo } from '../../components/Logo'
import { Button } from '../../components/ui'
import { useAuth } from '../../lib/auth-context'
import { cx } from '../../lib/cx'

const MENU = [
  { to: '/admin', rotulo: 'Início', icone: LayoutDashboard, fim: true },
  { to: '/admin/periodos', rotulo: 'Períodos', icone: CalendarRange },
  { to: '/admin/cursos', rotulo: 'Cursos', icone: GraduationCap },
  { to: '/admin/disciplinas', rotulo: 'Disciplinas', icone: BookOpen },
  { to: '/admin/turmas', rotulo: 'Turmas', icone: Library },
  { to: '/admin/alunos', rotulo: 'Alunos', icone: Users },
  { to: '/admin/administradores', rotulo: 'Administradores', icone: ShieldCheck },
  { to: '/admin/atividades', rotulo: 'Atividades', icone: History },
  { to: '/admin/perfil', rotulo: 'Meu perfil', icone: UserRound },
]

export function AdminLayout() {
  const { user, logout } = useAuth()

  const link = ({ isActive }: { isActive: boolean }) =>
    cx(
      'flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    )

  return (
    <div className="min-h-screen lg:flex">
      <PularParaConteudo />
      {/* Menu lateral (no celular vira uma barra no topo) */}
      <aside className="border-b border-slate-200 bg-superficie lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-4 lg:px-5">
          <Logo />
          <div className="flex items-center gap-1">
            {/* No celular fica aqui; na tela grande, embaixo, ao lado do Sair (aqui em cima não cabe) */}
            <div className="lg:hidden">
              <BotaoTema />
            </div>
            <span className="rounded-md bg-brand-800 px-2 py-0.5 text-xs font-medium text-white">Admin</span>
          </div>
        </div>
        <nav aria-label="Menu do painel" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0 lg:pt-2">
          {MENU.map(({ to, rotulo, icone: Icone, fim }) => (
            <NavLink key={to} to={to} end={fim} className={link}>
              <Icone className="size-4" aria-hidden />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-slate-200 p-4 lg:block">
          <p className="truncate text-sm font-medium text-slate-900">{user?.nome}</p>
          <p className="mb-3 truncate text-xs text-slate-500">{user?.email}</p>
          <div className="flex items-center gap-2">
            <Button variante="secondary" tamanho="sm" icone={LogOut} onClick={logout} className="flex-1">
              Sair
            </Button>
            <BotaoTema />
          </div>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64">
        <div className="mx-auto flex max-w-6xl justify-end px-4 pt-8 sm:px-6 lg:hidden">
          <Button variante="ghost" tamanho="sm" icone={LogOut} onClick={logout}>
            Sair
          </Button>
        </div>
        <AreaDoConteudo className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-6 lg:px-8 lg:pt-8" />
      </div>
    </div>
  )
}
