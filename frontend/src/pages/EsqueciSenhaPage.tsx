import { ArrowLeft, MailCheck, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { classeCampoEntrada, ErroDeEntrada, TelaDeEntrada } from '../components/TelaDeEntrada'
import { Button } from '../components/ui'
import { api } from '../lib/api'

const linkVoltar = 'inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300'

/** Pede o link para criar uma senha nova. A resposta é a mesma exista ou não a conta. */
export function EsqueciSenhaPage() {
  const location = useLocation()
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function pedir(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await api('/auth/esqueci-senha', { method: 'POST', body: { email: email.trim() } })
      setEnviado(true)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível pedir o link')
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <TelaDeEntrada titulo="Confira o seu e-mail" subtitulo={`Se houver uma conta com ${email.trim()}, enviamos um link para criar uma senha nova.`}>
        <div role="status" className="mt-8 space-y-4 rounded-xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-inset ring-brand-200 dark:text-brand-100">
          <MailCheck className="size-6 text-brand-700 dark:text-brand-300" aria-hidden />
          <p>O link vale por 1 hora e só pode ser usado uma vez.</p>
          <p>Não chegou em alguns minutos? Confira a caixa de spam. Se ainda assim não aparecer, procure a secretaria.</p>
        </div>
        <Link to="/login" className={`mt-6 ${linkVoltar}`}>
          <ArrowLeft className="size-4" aria-hidden />
          Voltar para o login
        </Link>
      </TelaDeEntrada>
    )
  }

  return (
    <TelaDeEntrada titulo="Esqueci minha senha" subtitulo="Informe o seu e-mail: enviaremos um link para você criar uma senha nova.">
      <form onSubmit={pedir} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={classeCampoEntrada}
            placeholder="voce@aluno.com"
          />
        </div>

        {erro && <ErroDeEntrada>{erro}</ErroDeEntrada>}

        <Button type="submit" icone={Send} carregando={enviando} className="w-full">
          Enviar link
        </Button>
      </form>
      <Link to="/login" className={`mt-6 ${linkVoltar}`}>
        <ArrowLeft className="size-4" aria-hidden />
        Voltar para o login
      </Link>
    </TelaDeEntrada>
  )
}
