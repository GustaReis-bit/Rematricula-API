import { Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useAlunos, useCursos } from '../../hooks/useAdmin'
import { classeInput } from '../../lib/estilos'
import type { Aluno } from '../../lib/types'

export function AlunosPage() {
  const cursos = useCursos()
  const [cursoId, setCursoId] = useState('')
  const [busca, setBusca] = useState('')
  const alunos = useAlunos({ cursoId: cursoId ? Number(cursoId) : undefined })
  const [editando, setEditando] = useState<Aluno | 'novo' | null>(null)
  const excluir = useAcao(rest.excluir('/alunos'), { sucesso: 'Aluno excluído', invalida: ['alunos', 'matriculas', 'turmas'], toastErro: true })

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (alunos.data ?? []).filter(
      (a) => !termo || `${a.usuario.nome} ${a.usuario.email} ${a.ra}`.toLowerCase().includes(termo),
    )
  }, [alunos.data, busca])

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Alunos"
        descricao="Cadastro dos alunos e de seus acessos ao portal."
        acoes={
          <Button icone={Plus} onClick={() => setEditando('novo')}>
            Novo aluno
          </Button>
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, e-mail ou RA" className={`${classeInput} pl-9`} />
        </div>
        <select aria-label="Curso" value={cursoId} onChange={(e) => setCursoId(e.target.value)} className={`${classeInput} sm:w-64`}>
          <option value="">Todos os cursos</option>
          {cursos.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.sigla} · {c.nome}
            </option>
          ))}
        </select>
      </div>

      {alunos.error ? (
        <Erro mensagem={alunos.error.message} onTentarNovamente={() => alunos.refetch()} />
      ) : alunos.isPending ? (
        <Carregando />
      ) : filtrados.length === 0 ? (
        <Card>
          <Vazio icone={Users} titulo={busca ? 'Nenhum aluno encontrado' : 'Nenhum aluno cadastrado'} />
        </Card>
      ) : (
        <Tabela colunas={['Aluno', 'RA', 'Curso', { rotulo: '', alinhar: 'direita' }]}>
          {filtrados.map((a) => (
            <tr key={a.id}>
              <Td>
                <Link to={`/admin/alunos/${a.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                  {a.usuario.nome}
                </Link>
                <p className="text-xs text-slate-500">{a.usuario.email}</p>
              </Td>
              <Td className="font-mono text-slate-600">{a.ra}</Td>
              <Td>
                <Badge tom="marca">{a.curso.sigla}</Badge>
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <Link to={`/admin/alunos/${a.id}`}>
                    <Button variante="ghost" tamanho="sm" icone={Eye}>
                      Histórico
                    </Button>
                  </Link>
                  <Button variante="ghost" tamanho="sm" icone={Pencil} onClick={() => setEditando(a)} title="Editar" />
                  <BotaoConfirmar
                    rotulo=""
                    icone={Trash2}
                    pergunta="Excluir aluno e matrículas?"
                    carregando={excluir.isPending && excluir.variables === a.id}
                    onConfirmar={() => excluir.mutate(a.id)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal aberto={editando !== null} titulo={editando === 'novo' ? 'Novo aluno' : 'Editar aluno'} onFechar={() => setEditando(null)}>
        {editando !== null && <FormAluno aluno={editando === 'novo' ? null : editando} onFechar={() => setEditando(null)} />}
      </Modal>
    </div>
  )
}

export function FormAluno({ aluno, onFechar }: { aluno: Aluno | null; onFechar: () => void }) {
  const cursos = useCursos()
  const [nome, setNome] = useState(aluno?.usuario.nome ?? '')
  const [email, setEmail] = useState(aluno?.usuario.email ?? '')
  const [ra, setRa] = useState(aluno?.ra ?? '')
  const [cursoId, setCursoId] = useState(String(aluno?.curso.id ?? ''))
  const [senha, setSenha] = useState('')

  const salvar = useAcao(
    () => {
      const dados = { nome, email, ra, cursoId: Number(cursoId), ...(senha ? { senha } : {}) }
      return aluno ? rest.atualizar('/alunos')({ id: aluno.id, dados }) : rest.criar('/alunos')(dados)
    },
    { sucesso: aluno ? 'Aluno atualizado' : 'Aluno cadastrado', invalida: ['alunos', 'matriculas'] },
  )

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <Campo rotulo="Nome completo" htmlFor="nome">
        <input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} className={classeInput} />
      </Campo>
      <Campo rotulo="E-mail" htmlFor="email" dica="Usado para entrar no portal.">
        <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={classeInput} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="RA" htmlFor="ra">
          <input id="ra" required maxLength={20} value={ra} onChange={(e) => setRa(e.target.value)} className={classeInput} />
        </Campo>
        <Campo rotulo="Curso" htmlFor="curso">
          <select id="curso" required value={cursoId} onChange={(e) => setCursoId(e.target.value)} className={classeInput}>
            <option value="" disabled>
              Selecione...
            </option>
            {cursos.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.sigla} · {c.nome}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo rotulo={aluno ? 'Nova senha' : 'Senha inicial'} htmlFor="senha" dica={aluno ? 'Deixe em branco para manter a atual.' : 'Mínimo de 8 caracteres.'}>
        <input
          id="senha"
          type="password"
          autoComplete="new-password"
          required={!aluno}
          minLength={8}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className={classeInput}
        />
      </Campo>
    </FormularioModal>
  )
}
