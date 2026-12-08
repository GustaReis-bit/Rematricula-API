import { Library, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useCursos, useDisciplinas, usePeriodos, useTurmas } from '../../hooks/useAdmin'
import { usePeriodoAtual } from '../../hooks/useAluno'
import { classeInput } from '../../lib/estilos'
import { DIA_LABEL, DIAS, horario } from '../../lib/format'
import type { DiaSemana, Turma } from '../../lib/types'

export function TurmasPage() {
  const atual = usePeriodoAtual()
  const periodos = usePeriodos()
  const cursos = useCursos()
  // undefined = ainda não escolheu → usa o período atual; '' = todos
  const [periodoEscolhido, setPeriodoEscolhido] = useState<string | undefined>()
  const [cursoId, setCursoId] = useState('')
  const periodo = periodoEscolhido ?? atual.data?.periodo?.codigo ?? ''
  const turmas = useTurmas({ periodoLetivo: periodo || undefined, cursoId: cursoId ? Number(cursoId) : undefined })
  const [editando, setEditando] = useState<Turma | 'nova' | null>(null)
  const excluir = useAcao(rest.excluir('/turmas'), { sucesso: 'Turma excluída', invalida: ['turmas'], toastErro: true })

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Turmas"
        descricao="Ofertas de disciplinas por período. Clique em Alunos para lançar os resultados."
        acoes={
          <Button icone={Plus} onClick={() => setEditando('nova')}>
            Nova turma
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <select aria-label="Período" value={periodo} onChange={(e) => setPeriodoEscolhido(e.target.value)} className={`${classeInput} w-auto`}>
          <option value="">Todos os períodos</option>
          {periodos.data?.map((p) => (
            <option key={p.codigo} value={p.codigo}>
              {p.codigo}
              {p.atual ? ' (atual)' : ''}
            </option>
          ))}
        </select>
        <select aria-label="Curso" value={cursoId} onChange={(e) => setCursoId(e.target.value)} className={`${classeInput} w-auto`}>
          <option value="">Todos os cursos</option>
          {cursos.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.sigla} · {c.nome}
            </option>
          ))}
        </select>
      </div>

      {turmas.error ? (
        <Erro mensagem={turmas.error.message} onTentarNovamente={() => turmas.refetch()} />
      ) : turmas.isPending ? (
        <Carregando />
      ) : turmas.data.length === 0 ? (
        <Card>
          <Vazio icone={Library} titulo="Nenhuma turma encontrada">
            {periodo ? `Não há turmas em ${periodo} com esse filtro.` : 'Cadastre a primeira turma.'}
          </Vazio>
        </Card>
      ) : (
        <Tabela colunas={['Disciplina', 'Professor e horário', 'Período', 'Ocupação', { rotulo: '', alinhar: 'direita' }]}>
          {turmas.data.map((t) => (
            <tr key={t.id}>
              <Td>
                <div className="flex items-center gap-2">
                  <Badge tom="marca">{t.disciplina.codigo}</Badge>
                  <span className="font-medium text-slate-900">{t.disciplina.nome}</span>
                </div>
              </Td>
              <Td className="text-slate-600">
                <p>{t.professor}</p>
                <p className="text-xs text-slate-500">{horario(t)}</p>
              </Td>
              <Td className="text-slate-600">{t.periodoLetivo}</Td>
              <Td>
                <Ocupacao turma={t} />
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <Link to={`/admin/turmas/${t.id}`}>
                    <Button variante="secondary" tamanho="sm" icone={Users}>
                      Alunos
                    </Button>
                  </Link>
                  <Button variante="ghost" tamanho="sm" icone={Pencil} onClick={() => setEditando(t)} title="Editar" />
                  <BotaoConfirmar
                    rotulo=""
                    icone={Trash2}
                    pergunta="Excluir?"
                    carregando={excluir.isPending && excluir.variables === t.id}
                    onConfirmar={() => excluir.mutate(t.id)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal aberto={editando !== null} titulo={editando === 'nova' ? 'Nova turma' : 'Editar turma'} largura="lg" onFechar={() => setEditando(null)}>
        {editando !== null && (
          <FormTurma turma={editando === 'nova' ? null : editando} periodoPadrao={periodo} onFechar={() => setEditando(null)} />
        )}
      </Modal>
    </div>
  )
}

export function Ocupacao({ turma }: { turma: Turma }) {
  const ocupadas = turma.matriculados ?? 0
  const pct = turma.vagas > 0 ? (ocupadas / turma.vagas) * 100 : 100
  const cor = pct >= 100 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="w-28">
      <p className="text-xs text-slate-600">
        <span className="font-semibold text-slate-900">{ocupadas}</span>/{turma.vagas} vagas
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full rounded-full ${cor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  )
}

function FormTurma({ turma, periodoPadrao, onFechar }: { turma: Turma | null; periodoPadrao: string; onFechar: () => void }) {
  const disciplinas = useDisciplinas()
  const periodos = usePeriodos()
  const [disciplinaId, setDisciplinaId] = useState(String(turma?.disciplina.id ?? ''))
  const [professor, setProfessor] = useState(turma?.professor ?? '')
  const [diaSemana, setDiaSemana] = useState<DiaSemana>(turma?.diaSemana ?? 'SEGUNDA')
  const [horaInicio, setHoraInicio] = useState(turma?.horaInicio ?? '19:00')
  const [horaFim, setHoraFim] = useState(turma?.horaFim ?? '21:00')
  const [periodoLetivo, setPeriodoLetivo] = useState(turma?.periodoLetivo ?? periodoPadrao)
  const [vagas, setVagas] = useState(String(turma?.vagas ?? 40))

  const salvar = useAcao(
    () => {
      const dados = { disciplinaId: Number(disciplinaId), professor, diaSemana, horaInicio, horaFim, periodoLetivo, vagas: Number(vagas) }
      return turma ? rest.atualizar('/turmas')({ id: turma.id, dados }) : rest.criar('/turmas')(dados)
    },
    // Mais vagas chamam a lista de espera: matrículas e fila mudam também
    { sucesso: turma ? 'Turma atualizada' : 'Turma criada', invalida: ['turmas', 'matriculas', 'lista-espera'] },
  )

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <Campo rotulo="Disciplina" htmlFor="disciplina" dica={turma?.matriculados ? 'A disciplina não pode mudar enquanto houver alunos matriculados.' : undefined}>
        <select id="disciplina" required value={disciplinaId} onChange={(e) => setDisciplinaId(e.target.value)} className={classeInput}>
          <option value="" disabled>
            Selecione...
          </option>
          {disciplinas.data?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.curso?.sigla} · {d.codigo} – {d.nome}
            </option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Professor" htmlFor="professor">
        <input id="professor" required value={professor} onChange={(e) => setProfessor(e.target.value)} placeholder="Prof. Ana Lima" className={classeInput} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo rotulo="Dia" htmlFor="dia">
          <select id="dia" value={diaSemana} onChange={(e) => setDiaSemana(e.target.value as DiaSemana)} className={classeInput}>
            {DIAS.map((d) => (
              <option key={d} value={d}>
                {DIA_LABEL[d]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Início" htmlFor="inicio">
          <input id="inicio" type="time" required value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} className={classeInput} />
        </Campo>
        <Campo rotulo="Fim" htmlFor="fim">
          <input id="fim" type="time" required value={horaFim} onChange={(e) => setHoraFim(e.target.value)} className={classeInput} />
        </Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Período letivo" htmlFor="periodo">
          <select id="periodo" required value={periodoLetivo} onChange={(e) => setPeriodoLetivo(e.target.value)} className={classeInput}>
            <option value="" disabled>
              Selecione...
            </option>
            {periodos.data?.map((p) => (
              <option key={p.codigo} value={p.codigo}>
                {p.codigo}
                {p.atual ? ' (atual)' : ''}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Vagas" htmlFor="vagas">
          <input id="vagas" type="number" min={1} max={500} required value={vagas} onChange={(e) => setVagas(e.target.value)} className={classeInput} />
        </Campo>
      </div>
    </FormularioModal>
  )
}
