import { Navigate, Outlet, useLocation } from 'react-router'
import { homeDoPerfil, useAuth } from '../lib/auth-context'
import type { Role } from '../lib/types'
import { Carregando } from './ui'

/** Só deixa passar usuário logado com o perfil exigido. */
export function RotaProtegida({ perfil }: { perfil: Role }) {
  const { user, carregando } = useAuth()
  const location = useLocation()

  if (carregando) return <Carregando texto="Verificando sessão..." />
  if (!user) return <Navigate to="/login" replace state={{ de: location.pathname }} />
  if (user.role !== perfil) return <Navigate to={homeDoPerfil(user)} replace />
  return <Outlet />
}
