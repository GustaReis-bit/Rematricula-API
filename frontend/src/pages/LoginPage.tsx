import { LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { classeCampoEntrada, ErroDeEntrada, TelaDeEntrada } from '../components/TelaDeEntrada'
import { Button } from '../components/ui'
import { homeDoPerfil, useAuth } from '../lib/auth-context'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (user) return <Navigate to={homeDoPerfil(user)} replace />

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      const logado = await login(email.trim(), senha)
      const destino = (location.state as { de?: string } | null)?.de
      navigate(destino ?? homeDoPerfil(logado), { replace: true })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <TelaDeEntrada titulo="Entrar" subtitulo="Use o e-mail e a senha cadastrados pela secretaria.">
      <form onSubmit={entrar} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={classeCampoEntrada}
            placeholder="voce@aluno.com"
          />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="senha" className="block text-sm font-medium text-slate-700">
              Senha
            </label>
            <Link
              to="/esqueci-senha"
              state={{ email: email.trim() }}
              className="text-sm font-medium text-brand-700 hover:underline dark:text-brand-300"
            >
              Esqueci minha senha
            </Link>
          </div>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className={classeCampoEntrada}
          />
        </div>

        {erro && <ErroDeEntrada>{erro}</ErroDeEntrada>}

        <Button type="submit" icone={LogIn} carregando={enviando} className="w-full">
          Entrar
        </Button>
      </form>
    </TelaDeEntrada>
  )
}
