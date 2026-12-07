import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { api, setUnauthorizedHandler, tokenStorage } from './api'
import { AuthContext } from './auth-context'
import type { AuthUser, LoginResponse } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [carregando, setCarregando] = useState(() => tokenStorage.get() !== null)

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  // Sessão expirada em qualquer requisição → volta para o login
  useEffect(() => {
    setUnauthorizedHandler((mensagem) => {
      logout()
      // A API avisa quando a sessão caiu por troca de senha; nos outros casos, o token expirou
      toast.error(/senha foi alterada/.test(mensagem) ? mensagem : 'Sua sessão expirou. Faça login novamente.')
    })
  }, [logout])

  // Ao abrir o site com um token salvo, recupera o usuário
  useEffect(() => {
    if (!tokenStorage.get()) return
    api<AuthUser>('/auth/me')
      .then(setUser)
      // Token inválido (401) já é tratado acima; uma falha de rede não deve encerrar a sessão
      .catch(() => {})
      .finally(() => setCarregando(false))
  }, [])

  const login = useCallback(async (email: string, senha: string) => {
    const { access_token } = await api<LoginResponse>('/auth/login', { method: 'POST', body: { email, senha } })
    tokenStorage.set(access_token)
    const me = await api<AuthUser>('/auth/me')
    setUser(me)
    return me
  }, [])

  const trocarToken = useCallback(
    async (token: string) => {
      tokenStorage.set(token)
      setUser(await api<AuthUser>('/auth/me'))
      queryClient.clear() // dados pedidos com o token antigo podem ter vindo como erro (403)
    },
    [queryClient],
  )

  const value = useMemo(() => ({ user, carregando, login, logout, trocarToken }), [user, carregando, login, logout, trocarToken])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
