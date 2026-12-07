import { createContext, useContext } from 'react'
import type { AuthUser } from './types'

export interface AuthContextValue {
  user: AuthUser | null
  carregando: boolean
  login: (email: string, senha: string) => Promise<AuthUser>
  logout: () => void
  /** Guarda um token novo (ex.: depois de trocar a senha) e recarrega o usuário. */
  trocarToken: (token: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}

/** Rota inicial de cada perfil. */
export const homeDoPerfil = (user: AuthUser) => (user.role === 'admin' ? '/admin' : '/aluno/rematricula')

/** Página de perfil (onde se troca a senha) de cada perfil. */
export const perfilDoUsuario = (user: AuthUser) => (user.role === 'admin' ? '/admin/perfil' : '/aluno/perfil')
