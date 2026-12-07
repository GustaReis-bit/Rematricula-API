import { Navigate, Outlet, useLocation } from 'react-router'
import { homeDoPerfil, perfilDoUsuario, useAuth } from '../lib/auth-context'
import type { Role } from '../lib/types'
import { Carregando } from './ui'

/** Só deixa passar usuário logado com o perfil exigido. */
export function RotaProtegida({ perfil }: { perfil: Role }) {
  const { user, carregando } = useAuth()
  const location = useLocation()

  if (carregando) return <Carregando texto="Verificando sessão..." />
  if (!user) return <Navigate to="/login" replace state={{ de: location.pathname }} />
  if (user.role !== perfil) return <Navigate to={homeDoPerfil(user)} replace />
  // Senha de exemplo: a API só libera a troca de senha, então as outras telas não carregariam
  if (user.trocarSenha && location.pathname !== perfilDoUsuario(user)) return <Navigate to={perfilDoUsuario(user)} replace />
  return <Outlet />
}
