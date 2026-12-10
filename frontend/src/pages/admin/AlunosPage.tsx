import { Eye, FileUp, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Paginacao } from '../../components/Paginacao'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useAlunos, useCursos } from '../../hooks/useAdmin'
import { useAtrasado } from '../../hooks/useAtrasado'
import { classeInput } from '../../lib/estilos'
import { lerPagina } from '../../lib/paginacao'
import type { Aluno } from '../../lib/types'
import { ImportarAlunos } from './ImportarAlunos'

export function AlunosPage() {
  const cursos = useCursos()
  // Filtros e página ficam na URL: voltar do histórico de um aluno mantém a lista onde estava
  const [params, setParams] = useSearchParams()
  const cursoId = params.get('curso') ?? ''
  const pagina = lerPagina(params.get('pagina'))
  const [busca, setBusca] = useState(params.get('busca') ?? '')
  const buscaAtrasada = useAtrasado(busca.trim())

  /** Muda filtros na URL; mudar um filtro volta para a página 1. */
  const mudar = (novos: Record<string, string | number>) =>
    setParams(
      (atual) => {
        const proximo = new URLSearchParams(atual)
        if (!('pagina' in novos)) proximo.delete('pagina')
        for (const [chave, valor] of Object.entries(novos)) {
          if (valor === '' || (chave === 'pagina' && valor === 1)) proximo.delete(chave)
          else proximo.set(chave, String(valor))
        }
        return proximo
      },
      { replace: true },
    )

  useEffect(() => {
    if (buscaAtrasada !== (params.get('busca') ?? '')) mudar({ busca: buscaAtrasada })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando a busca para de mudar
  }, [buscaAtrasada])

  const alunos = useAlunos({
    cursoId: cursoId ? Number(cursoId) : undefined,
    busca: params.get('busca') ?? undefined,
    pagina,
  })
  const [editando, setEditando] = useState<Aluno | 'novo' | null>(null)
  const [importando, setImportando] = useState(false)
  const excluir = useAcao(rest.excluir('/alunos'), { sucesso: 'Aluno excluído', invalida: ['alunos', 'matriculas', 'turmas'], toastErro: true })

  const lista = alunos.data?.itens ?? []
  const filtrando = Boolean(params.get('busca') || cursoId)

  // Página que ficou vazia (ex.: excluiu o último aluno dela, ou link antigo): vai para a última que existe
  const totalPaginas = alunos.data?.totalPaginas
  useEffect(() => {
    if (totalPaginas !== undefined && !alunos.isPlaceholderData && pagina > Math.max(totalPaginas, 1)) {
      mudar({ pagina: Math.max(totalPaginas, 1) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando a página ou o total mudam
  }, [totalPaginas, pagina, alunos.isPlaceholderData])

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Alunos"
        descricao="Cadastro dos alunos e de seus acessos ao portal."
        acoes={
          <>
            <Button variante="secondary" icone={FileUp} onClick={() => setImportando(true)}>
              Importar planilha
            </Button>
            <Button icone={Plus} onClick={() => setEditando('novo')}>
              Novo aluno
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, e-mail ou RA" aria-label="Buscar por nome, e-mail ou RA" className={`${classeInput} pl-9`} />
        </div>
        <select aria-label="Curso" value={cursoId} onChange={(e) => mudar({ curso: e.target.value })} className={`${classeInput} sm:w-64`}>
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
      ) : lista.length === 0 ? (
        <Card>
          <Vazio icone={Users} titulo={filtrando ? 'Nenhum aluno encontrado' : 'Nenhum aluno cadastrado'}>
            {filtrando && 'Tente outra busca ou outro curso.'}
          </Vazio>
        </Card>
      ) : (
        <div className={alunos.isPlaceholderData ? 'space-y-3 opacity-60 transition-opacity' : 'space-y-3'}>
          <Tabela colunas={['Aluno', 'RA', 'Curso', { rotulo: '', alinhar: 'direita' }]}>
            {lista.map((a) => (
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
          {alunos.data && <Paginacao pagina={alunos.data} onMudar={(n) => mudar({ pagina: n })} />}
        </div>
      )}

      <Modal aberto={importando} titulo="Importar alunos" descricao="Cadastre vários alunos de uma vez a partir de uma planilha." largura="lg" onFechar={() => setImportando(false)}>
        {importando && <ImportarAlunos onFechar={() => setImportando(false)} />}
      </Modal>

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
