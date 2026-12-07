import { CalendarCheck, ListChecks, LogIn, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { BotaoTema } from '../components/BotaoTema'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui'
import { homeDoPerfil, useAuth } from '../lib/auth-context'

const DESTAQUES = [
  { icone: ListChecks, texto: 'Veja as turmas abertas do seu curso e as vagas em tempo real' },
  { icone: ShieldCheck, texto: 'Pré-requisitos e choques de horário verificados automaticamente' },
  { icone: CalendarCheck, texto: 'Monte sua grade e acompanhe seu histórico' },
]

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
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel institucional */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-brand-800 to-brand-900 p-12 lg:flex">
        <Logo claro />
        <div className="space-y-8">
          <h1 className="text-4xl font-semibold leading-tight text-white">
            Sua rematrícula,
            <br />
            sem fila e sem surpresa.
          </h1>
          <ul className="space-y-4">
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-start gap-3 text-brand-100">
                <Icone className="mt-0.5 size-5 shrink-0 text-brand-300" />
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-brand-300">Projeto acadêmico · NestJS + React</p>
      </aside>

      {/* Formulário */}
      <main className="relative flex items-center justify-center px-6 py-12">
        <div className="absolute right-4 top-4">
          <BotaoTema />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-semibold text-slate-900">Entrar</h2>
          <p className="mt-1 text-sm text-slate-500">Use o e-mail e a senha cadastrados pela secretaria.</p>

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
                className="mt-1.5 block w-full rounded-lg border-0 px-3 py-2 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-600"
                placeholder="voce@aluno.com"
              />
            </div>
            <div>
              <label htmlFor="senha" className="block text-sm font-medium text-slate-700">
                Senha
              </label>
              <input
                id="senha"
                type="password"
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border-0 px-3 py-2 text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-600"
              />
            </div>

            {erro && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
                {erro}
              </p>
            )}

            <Button type="submit" icone={LogIn} carregando={enviando} className="w-full">
              Entrar
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
