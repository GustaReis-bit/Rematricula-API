import { Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useAdmins } from '../../hooks/useAdmin'
import { useAuth } from '../../lib/auth-context'
import { classeInput } from '../../lib/estilos'
import { data } from '../../lib/format'

export function AdministradoresPage() {
  const { user } = useAuth()
  const admins = useAdmins()
  const [criando, setCriando] = useState(false)
  const excluir = useAcao(rest.excluir('/admins'), { sucesso: 'Administrador excluído', invalida: ['admins'], toastErro: true })

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Administradores"
        descricao="Pessoas com acesso a este painel. Quem é excluído perde o acesso na hora."
        acoes={
          <Button icone={Plus} onClick={() => setCriando(true)}>
            Novo administrador
          </Button>
        }
      />

      {admins.error ? (
        <Erro mensagem={admins.error.message} onTentarNovamente={() => admins.refetch()} />
      ) : admins.isPending ? (
        <Carregando />
      ) : admins.data.length === 0 ? (
        <Card>
          <Vazio icone={ShieldCheck} titulo="Nenhum administrador" />
        </Card>
      ) : (
        <Tabela colunas={['Nome', 'E-mail', 'Desde', '']}>
          {admins.data.map((a) => (
            <tr key={a.id}>
              <Td className="font-medium text-slate-900">
                {a.nome} {a.id === user?.id && <Badge tom="marca">Você</Badge>}
              </Td>
              <Td className="text-slate-600">{a.email}</Td>
              <Td className="text-slate-600">{data(a.criadoEm)}</Td>
              <Td>
                {/* A API não deixa excluir a própria conta: assim ninguém se tranca fora do painel */}
                {a.id !== user?.id && (
                  <div className="flex justify-end">
                    <BotaoConfirmar
                      rotulo="Excluir"
                      icone={Trash2}
                      pergunta="Excluir?"
                      carregando={excluir.isPending && excluir.variables === a.id}
                      onConfirmar={() => excluir.mutate(a.id)}
                    />
                  </div>
                )}
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal aberto={criando} titulo="Novo administrador" descricao="Terá acesso total ao painel." onFechar={() => setCriando(false)}>
        {criando && <FormAdmin onFechar={() => setCriando(false)} />}
      </Modal>
    </div>
  )
}

function FormAdmin({ onFechar }: { onFechar: () => void }) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const salvar = useAcao(() => rest.criar('/admins')({ nome, email, senha }), { sucesso: 'Administrador cadastrado', invalida: ['admins'] })

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <Campo rotulo="Nome" htmlFor="nome">
        <input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} className={classeInput} />
      </Campo>
      <Campo rotulo="E-mail" htmlFor="email">
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={classeInput} />
      </Campo>
      <Campo rotulo="Senha" htmlFor="senha" dica="Mínimo de 8 caracteres.">
        <input id="senha" type="password" autoComplete="new-password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} className={classeInput} />
      </Campo>
    </FormularioModal>
  )
}
