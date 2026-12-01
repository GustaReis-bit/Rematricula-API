import { Navigate, Route, Routes } from 'react-router'
import { RotaProtegida } from './components/RotaProtegida'
import { Carregando } from './components/ui'
import { homeDoPerfil, useAuth } from './lib/auth-context'
import { AdminPage } from './pages/admin/AdminPage'
import { AlunoLayout } from './pages/aluno/AlunoLayout'
import { HistoricoPage } from './pages/aluno/HistoricoPage'
import { RematriculaPage } from './pages/aluno/RematriculaPage'
import { LoginPage } from './pages/LoginPage'

/** "/" leva cada perfil para a sua área. */
function Inicio() {
  const { user, carregando } = useAuth()
  if (carregando) return <Carregando />
  return <Navigate to={user ? homeDoPerfil(user) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RotaProtegida perfil="aluno" />}>
        <Route path="/aluno" element={<AlunoLayout />}>
          <Route index element={<Navigate to="rematricula" replace />} />
          <Route path="rematricula" element={<RematriculaPage />} />
          <Route path="historico" element={<HistoricoPage />} />
        </Route>
      </Route>

      <Route element={<RotaProtegida perfil="admin" />}>
        <Route path="/admin" element={<AdminPage />} />
      </Route>

      <Route path="*" element={<Inicio />} />
    </Routes>
  )
}
