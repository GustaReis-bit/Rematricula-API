import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { RotaProtegida } from './components/RotaProtegida'
import { Carregando } from './components/ui'
import { homeDoPerfil, useAuth } from './lib/auth-context'
import { LoginPage } from './pages/LoginPage'
import { NaoEncontradoPage } from './pages/NaoEncontradoPage'

/**
 * Carrega a página só quando alguém a abre: quem entra como aluno não baixa o painel do admin,
 * e a tela de login abre sem esperar o resto do site.
 */
function pagina<N extends string>(importar: () => Promise<Record<N, ComponentType>>, nome: N) {
  return lazy(() => importar().then((modulo) => ({ default: modulo[nome] })))
}

const AdminLayout = pagina(() => import('./pages/admin/AdminLayout'), 'AdminLayout')
const AtividadesPage = pagina(() => import('./pages/admin/AtividadesPage'), 'AtividadesPage')
const AdministradoresPage = pagina(() => import('./pages/admin/AdministradoresPage'), 'AdministradoresPage')
const AlunoDetalhePage = pagina(() => import('./pages/admin/AlunoDetalhePage'), 'AlunoDetalhePage')
const AlunosPage = pagina(() => import('./pages/admin/AlunosPage'), 'AlunosPage')
const CursosPage = pagina(() => import('./pages/admin/CursosPage'), 'CursosPage')
const DashboardPage = pagina(() => import('./pages/admin/DashboardPage'), 'DashboardPage')
const DisciplinasPage = pagina(() => import('./pages/admin/DisciplinasPage'), 'DisciplinasPage')
const PeriodosPage = pagina(() => import('./pages/admin/PeriodosPage'), 'PeriodosPage')
const TurmaDetalhePage = pagina(() => import('./pages/admin/TurmaDetalhePage'), 'TurmaDetalhePage')
const TurmasPage = pagina(() => import('./pages/admin/TurmasPage'), 'TurmasPage')
const AlunoLayout = pagina(() => import('./pages/aluno/AlunoLayout'), 'AlunoLayout')
const ComprovantePage = pagina(() => import('./pages/aluno/ComprovantePage'), 'ComprovantePage')
const HistoricoPage = pagina(() => import('./pages/aluno/HistoricoPage'), 'HistoricoPage')
const RematriculaPage = pagina(() => import('./pages/aluno/RematriculaPage'), 'RematriculaPage')
const EsqueciSenhaPage = pagina(() => import('./pages/EsqueciSenhaPage'), 'EsqueciSenhaPage')
const PerfilPage = pagina(() => import('./pages/PerfilPage'), 'PerfilPage')
const RedefinirSenhaPage = pagina(() => import('./pages/RedefinirSenhaPage'), 'RedefinirSenhaPage')

/** "/" leva cada perfil para a sua área. */
function Inicio() {
  const { user, carregando } = useAuth()
  if (carregando) return <Carregando />
  return <Navigate to={user ? homeDoPerfil(user) : '/login'} replace />
}

export default function App() {
  return (
    <Suspense fallback={<Carregando />}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/esqueci-senha" element={<EsqueciSenhaPage />} />
        <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />

        <Route element={<RotaProtegida perfil="aluno" />}>
          <Route path="/aluno" element={<AlunoLayout />}>
            <Route index element={<Navigate to="rematricula" replace />} />
            <Route path="rematricula" element={<RematriculaPage />} />
            <Route path="historico" element={<HistoricoPage />} />
            <Route path="comprovante" element={<ComprovantePage />} />
            <Route path="perfil" element={<PerfilPage />} />
          </Route>
        </Route>

        <Route element={<RotaProtegida perfil="admin" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="periodos" element={<PeriodosPage />} />
            <Route path="cursos" element={<CursosPage />} />
            <Route path="disciplinas" element={<DisciplinasPage />} />
            <Route path="turmas" element={<TurmasPage />} />
            <Route path="turmas/:id" element={<TurmaDetalhePage />} />
            <Route path="alunos" element={<AlunosPage />} />
            <Route path="alunos/:id" element={<AlunoDetalhePage />} />
            <Route path="administradores" element={<AdministradoresPage />} />
            <Route path="atividades" element={<AtividadesPage />} />
            <Route path="perfil" element={<PerfilPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NaoEncontradoPage />} />
      </Routes>
    </Suspense>
  )
}
