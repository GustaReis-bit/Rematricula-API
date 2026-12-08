import { ArrowLeft, KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { classeCampoEntrada, ErroDeEntrada, TelaDeEntrada } from '../components/TelaDeEntrada'
import { Button } from '../components/ui'
import { api } from '../lib/api'

/** Aberta pelo link do e-mail de "esqueci minha senha". */
export function RedefinirSenhaPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  // Convite de quem foi cadastrado pela planilha: a pessoa cria a primeira senha
  const convite = params.get('convite') === '1'
  const navigate = useNavigate()
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (novaSenha !== confirmacao) {
      setErro('A confirmação não é igual à nova senha')
      return
    }
    setEnviando(true)
    try {
      await api('/auth/redefinir-senha', { method: 'POST', body: { token, novaSenha } })
      toast.success('Senha criada. Entre com a senha nova.')
      navigate('/login', { replace: true })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível criar a senha')
    } finally {
      setEnviando(false)
    }
  }

  const voltar = (
    <Link to="/esqueci-senha" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300">
      <ArrowLeft className="size-4" aria-hidden />
      Pedir um link novo
    </Link>
  )

  if (!token) {
    return (
      <TelaDeEntrada titulo="Link incompleto" subtitulo="Abra o link exatamente como chegou no e-mail, ou peça um novo.">
        {voltar}
      </TelaDeEntrada>
    )
  }

  return (
    <TelaDeEntrada
      titulo={convite ? 'Boas-vindas! Crie sua senha' : 'Criar senha nova'}
      subtitulo={
        convite
          ? 'É com ela e com o seu e-mail que você vai entrar na Rematrícula.'
          : 'Depois disso, as sessões abertas com a senha antiga são encerradas.'
      }
    >
      <form onSubmit={salvar} className="mt-8 space-y-5">
        <div>
          <label htmlFor="nova-senha" className="block text-sm font-medium text-slate-700">
            Nova senha
          </label>
          <input
            id="nova-senha"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            autoFocus
            aria-describedby="dica-senha"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            className={classeCampoEntrada}
          />
          <p id="dica-senha" className="mt-1 text-xs text-slate-500">
            Mínimo de 8 caracteres.
          </p>
        </div>
        <div>
          <label htmlFor="confirmacao" className="block text-sm font-medium text-slate-700">
            Confirme a nova senha
          </label>
          <input
            id="confirmacao"
            type="password"
            autoComplete="new-password"
            required
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            className={classeCampoEntrada}
          />
        </div>

        {erro && <ErroDeEntrada>{erro}</ErroDeEntrada>}

        <Button type="submit" icone={KeyRound} carregando={enviando} className="w-full">
          Criar senha
        </Button>
      </form>
      {voltar}
    </TelaDeEntrada>
  )
}
