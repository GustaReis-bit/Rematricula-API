import { BookOpen, GitBranch, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useCursos, useDisciplinas, usePrerequisitosAdmin } from '../../hooks/useAdmin'
import { classeInput } from '../../lib/estilos'
import type { Disciplina } from '../../lib/types'

export function DisciplinasPage() {
  const [params, setParams] = useSearchParams()
  const cursoId = params.get('curso') ? Number(params.get('curso')) : undefined
  const cursos = useCursos()
  const disciplinas = useDisciplinas({ cursoId })
  const prerequisitos = usePrerequisitosAdmin()
  const [editando, setEditando] = useState<Disciplina | 'nova' | null>(null)
  const [requisitosDe, setRequisitosDe] = useState<Disciplina | null>(null)
  const excluir = useAcao(rest.excluir('/disciplinas'), { sucesso: 'Disciplina excluída', invalida: ['disciplinas', 'prerequisitos'], toastErro: true })

  const requisitos = (d: Disciplina) => (prerequisitos.data ?? []).filter((p) => p.disciplina.id === d.id)

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Disciplinas"
        descricao="Disciplinas de cada curso e seus pré-requisitos."
        acoes={
          <>
            <select
              aria-label="Filtrar por curso"
              value={cursoId ?? ''}
              onChange={(e) => setParams(e.target.value ? { curso: e.target.value } : {})}
              className={`${classeInput} w-auto`}
            >
              <option value="">Todos os cursos</option>
              {cursos.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.sigla} · {c.nome}
                </option>
              ))}
            </select>
            <Button icone={Plus} onClick={() => setEditando('nova')}>
              Nova disciplina
            </Button>
          </>
        }
      />

      {disciplinas.error ? (
        <Erro mensagem={disciplinas.error.message} onTentarNovamente={() => disciplinas.refetch()} />
      ) : disciplinas.isPending ? (
        <Carregando />
      ) : disciplinas.data.length === 0 ? (
        <Card>
          <Vazio icone={BookOpen} titulo="Nenhuma disciplina encontrada" />
        </Card>
      ) : (
        <Tabela colunas={['Código', 'Disciplina', 'Curso', 'Pré-requisitos', { rotulo: '', alinhar: 'direita' }]}>
          {disciplinas.data.map((d) => (
            <tr key={d.id}>
              <Td>
                <Badge tom="marca">{d.codigo}</Badge>
              </Td>
              <Td>
                <p className="font-medium text-slate-900">{d.nome}</p>
                <p className="text-xs text-slate-500">{d.cargaHoraria}h</p>
              </Td>
              <Td className="text-slate-600">{d.curso?.sigla}</Td>
              <Td>
                <button onClick={() => setRequisitosDe(d)} className="flex flex-wrap items-center gap-1 text-left">
                  {requisitos(d).length === 0 ? (
                    <span className="text-slate-500 hover:text-brand-700">Nenhum · definir</span>
                  ) : (
                    requisitos(d).map((p) => <Badge key={p.id}>{p.requisito.codigo}</Badge>)
                  )}
                </button>
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <Button variante="ghost" tamanho="sm" icone={GitBranch} onClick={() => setRequisitosDe(d)} title="Pré-requisitos" />
                  <Button variante="ghost" tamanho="sm" icone={Pencil} onClick={() => setEditando(d)}>
                    Editar
                  </Button>
                  <BotaoConfirmar
                    rotulo="Excluir"
                    icone={Trash2}
                    pergunta="Excluir?"
                    carregando={excluir.isPending && excluir.variables === d.id}
                    onConfirmar={() => excluir.mutate(d.id)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal aberto={editando !== null} titulo={editando === 'nova' ? 'Nova disciplina' : 'Editar disciplina'} onFechar={() => setEditando(null)}>
        {editando !== null && (
          <FormDisciplina disciplina={editando === 'nova' ? null : editando} cursoPadrao={cursoId} onFechar={() => setEditando(null)} />
        )}
      </Modal>

      <Modal
        aberto={requisitosDe !== null}
        titulo={`Pré-requisitos de ${requisitosDe?.codigo ?? ''}`}
        descricao="Disciplinas que o aluno precisa ter aprovado antes de cursar esta."
        onFechar={() => setRequisitosDe(null)}
      >
        {requisitosDe && <GerenciarPrerequisitos disciplina={requisitosDe} />}
      </Modal>
    </div>
  )
}

function FormDisciplina({ disciplina, cursoPadrao, onFechar }: { disciplina: Disciplina | null; cursoPadrao?: number; onFechar: () => void }) {
  const cursos = useCursos()
  const [codigo, setCodigo] = useState(disciplina?.codigo ?? '')
  const [nome, setNome] = useState(disciplina?.nome ?? '')
  const [cargaHoraria, setCargaHoraria] = useState(String(disciplina?.cargaHoraria ?? 60))
  const [cursoId, setCursoId] = useState(String(disciplina?.curso?.id ?? cursoPadrao ?? ''))

  const salvar = useAcao(
    () => {
      const dados = { codigo, nome, cargaHoraria: Number(cargaHoraria), cursoId: Number(cursoId) }
      return disciplina ? rest.atualizar('/disciplinas')({ id: disciplina.id, dados }) : rest.criar('/disciplinas')(dados)
    },
    { sucesso: disciplina ? 'Disciplina atualizada' : 'Disciplina criada', invalida: ['disciplinas', 'turmas'] },
  )

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <Campo rotulo="Código" htmlFor="codigo">
          <input id="codigo" required maxLength={20} value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="MAT101" className={classeInput} />
        </Campo>
        <Campo rotulo="Nome" htmlFor="nome">
          <input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Cálculo I" className={classeInput} />
        </Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <Campo rotulo="Carga horária" htmlFor="carga">
          <input id="carga" type="number" min={1} required value={cargaHoraria} onChange={(e) => setCargaHoraria(e.target.value)} className={classeInput} />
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
    </FormularioModal>
  )
}

function GerenciarPrerequisitos({ disciplina }: { disciplina: Disciplina }) {
  const prerequisitos = usePrerequisitosAdmin()
  const doCurso = useDisciplinas({ cursoId: disciplina.curso?.id })
  const [novo, setNovo] = useState('')

  const atuais = (prerequisitos.data ?? []).filter((p) => p.disciplina.id === disciplina.id)
  const opcoes = (doCurso.data ?? []).filter((d) => d.id !== disciplina.id && !atuais.some((p) => p.requisito.id === d.id))

  const adicionar = useAcao(() => rest.criar('/prerequisitos')({ disciplinaId: disciplina.id, requisitoId: Number(novo) }), {
    sucesso: 'Pré-requisito adicionado',
    invalida: ['prerequisitos'],
    toastErro: true,
  })
  const remover = useAcao(rest.excluir('/prerequisitos'), { sucesso: 'Pré-requisito removido', invalida: ['prerequisitos'], toastErro: true })

  if (prerequisitos.isPending || doCurso.isPending) return <Carregando />

  return (
    <div className="space-y-4">
      {atuais.length === 0 ? (
        <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">Nenhum pré-requisito: qualquer aluno do curso pode cursar.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
          {atuais.map((p) => (
            <li key={p.id} className="flex items-center justify-between px-3 py-2">
              <span className="text-sm">
                <Badge tom="marca">{p.requisito.codigo}</Badge> <span className="ml-1 text-slate-700">{p.requisito.nome}</span>
              </span>
              <Button variante="ghost" tamanho="sm" icone={X} carregando={remover.isPending && remover.variables === p.id} onClick={() => remover.mutate(p.id)}>
                Remover
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (novo) adicionar.mutate(undefined, { onSuccess: () => setNovo('') })
        }}
      >
        <select aria-label="Disciplina exigida" value={novo} onChange={(e) => setNovo(e.target.value)} className={classeInput}>
          <option value="">Adicionar pré-requisito...</option>
          {opcoes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.codigo} · {d.nome}
            </option>
          ))}
        </select>
        <Button type="submit" icone={Plus} disabled={!novo} carregando={adicionar.isPending}>
          Adicionar
        </Button>
      </form>
      <p className="text-xs text-slate-500">A API impede pré-requisitos circulares (ex.: A exige B e B exige A).</p>
    </div>
  )
}
