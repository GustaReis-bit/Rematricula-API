import { useMutation } from '@tanstack/react-query'
import { KeyRound, ShieldAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Cabecalho } from '../components/Cabecalho'
import { Campo } from '../components/form'
import { Button, Card } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth-context'
import { classeInput } from '../lib/estilos'
import type { LoginResponse } from '../lib/types'

/** Dados do usuário logado e troca da própria senha (aluno e admin). */
export function PerfilPage() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Meu perfil" descricao="Seus dados de acesso." />
      {user?.trocarSenha && (
        <div role="alert" className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">Troque sua senha para continuar</p>
            <p>
              Você entrou com uma senha de exemplo, que aparece no código do projeto e qualquer pessoa conhece. Escolha uma
              senha nova abaixo; depois disso, o resto do sistema é liberado.
            </p>
          </div>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-semibold text-slate-900">Dados</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="text-slate-500">Nome</dt>
              <dd className="font-medium text-slate-900">{user?.nome}</dd>
            </div>
            <div>
              <dt className="text-slate-500">E-mail</dt>
              <dd className="font-medium text-slate-900">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Perfil</dt>
              <dd className="font-medium text-slate-900">{user?.role === 'admin' ? 'Administrador' : 'Aluno'}</dd>
            </div>
          </dl>
          {user?.role === 'aluno' && (
            <p className="mt-5 text-xs text-slate-500">Para corrigir nome ou e-mail, procure a secretaria.</p>
          )}
        </Card>
        <FormSenha email={user?.email ?? ''} />
      </div>
    </div>
  )
}

function FormSenha({ email }: { email: string }) {
  const { trocarToken } = useAuth()
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const alterar = useMutation({
    mutationFn: () => api<LoginResponse>('/auth/senha', { method: 'PATCH', body: { senhaAtual, novaSenha } }),
    onSuccess: async ({ access_token }) => {
      // A troca encerra todas as sessões; esta continua com o token novo (e sem a trava da senha de exemplo)
      await trocarToken(access_token)
      toast.success('Senha alterada. Se você estava logado em outro aparelho, aquela sessão foi encerrada.')
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmacao('')
    },
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    alterar.reset()
    if (novaSenha !== confirmacao) {
      setErroLocal('A confirmação não é igual à nova senha')
      return
    }
    setErroLocal(null)
    alterar.mutate()
  }

  const erro = erroLocal ?? alterar.error?.message

  return (
    <Card className="p-6">
      <h2 className="font-semibold text-slate-900">Trocar senha</h2>
      <form onSubmit={enviar} className="mt-4 space-y-4">
        {/* Ajuda o gerenciador de senhas a saber de qual conta é a senha */}
        <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
        <Campo rotulo="Senha atual" htmlFor="senha-atual">
          <input id="senha-atual" type="password" autoComplete="current-password" required value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} className={classeInput} />
        </Campo>
        <Campo rotulo="Nova senha" htmlFor="nova-senha" dica="Mínimo de 8 caracteres.">
          <input id="nova-senha" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} className={classeInput} />
        </Campo>
        <Campo rotulo="Confirme a nova senha" htmlFor="confirmacao">
          <input id="confirmacao" type="password" autoComplete="new-password" required value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} className={classeInput} />
        </Campo>
        {erro && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {erro}
          </p>
        )}
        <Button type="submit" icone={KeyRound} carregando={alterar.isPending}>
          Trocar senha
        </Button>
      </form>
    </Card>
  )
}
