import { Navigate, Route, Routes } from 'react-router'
import { RotaProtegida } from './components/RotaProtegida'
import { Carregando } from './components/ui'
import { homeDoPerfil, useAuth } from './lib/auth-context'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AtividadesPage } from './pages/admin/AtividadesPage'
import { AdministradoresPage } from './pages/admin/AdministradoresPage'
import { AlunoDetalhePage } from './pages/admin/AlunoDetalhePage'
import { AlunosPage } from './pages/admin/AlunosPage'
import { CursosPage } from './pages/admin/CursosPage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { DisciplinasPage } from './pages/admin/DisciplinasPage'
import { PeriodosPage } from './pages/admin/PeriodosPage'
import { TurmaDetalhePage } from './pages/admin/TurmaDetalhePage'
import { TurmasPage } from './pages/admin/TurmasPage'
import { AlunoLayout } from './pages/aluno/AlunoLayout'
import { ComprovantePage } from './pages/aluno/ComprovantePage'
import { HistoricoPage } from './pages/aluno/HistoricoPage'
import { RematriculaPage } from './pages/aluno/RematriculaPage'
import { EsqueciSenhaPage } from './pages/EsqueciSenhaPage'
import { LoginPage } from './pages/LoginPage'
import { NaoEncontradoPage } from './pages/NaoEncontradoPage'
import { PerfilPage } from './pages/PerfilPage'
import { RedefinirSenhaPage } from './pages/RedefinirSenhaPage'

/** "/" leva cada perfil para a sua área. */
function Inicio() {
  const { user, carregando } = useAuth()
  if (carregando) return <Carregando />
  return <Navigate to={user ? homeDoPerfil(user) : '/login'} replace />
}

export default function App() {
  return (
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
  )
}
