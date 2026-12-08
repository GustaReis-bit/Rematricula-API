import { CalendarRange, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, usePeriodos } from '../../hooks/useAdmin'
import { classeInput } from '../../lib/estilos'
import { dataHora, deInputDataHora, paraInputDataHora } from '../../lib/format'
import type { PeriodoLetivo } from '../../lib/types'

const SITUACAO = {
  AGUARDANDO: { tom: 'aviso', rotulo: 'Aguardando abertura' },
  ABERTA: { tom: 'sucesso', rotulo: 'Rematrícula aberta' },
  ENCERRADA: { tom: 'neutro', rotulo: 'Encerrada' },
} as const

export function SituacaoJanelaBadge({ situacao }: { situacao: PeriodoLetivo['situacaoJanela'] }) {
  return <Badge tom={SITUACAO[situacao].tom}>{SITUACAO[situacao].rotulo}</Badge>
}

export function PeriodosPage() {
  const periodos = usePeriodos()
  const [editando, setEditando] = useState<PeriodoLetivo | 'novo' | null>(null)

  const tornarAtual = useAcao(rest.atualizar('/periodos'), {
    sucesso: ({ id }) => `${id} agora é o período atual`,
    invalida: ['periodos', 'turmas'],
    toastErro: true,
  })
  const excluir = useAcao(rest.excluir('/periodos'), { sucesso: 'Período excluído', invalida: ['periodos'], toastErro: true })

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Períodos letivos"
        descricao="Defina o período atual e a janela em que os alunos podem fazer a rematrícula."
        acoes={
          <Button icone={Plus} onClick={() => setEditando('novo')}>
            Novo período
          </Button>
        }
      />

      {periodos.error ? (
        <Erro mensagem={periodos.error.message} onTentarNovamente={() => periodos.refetch()} />
      ) : periodos.isPending ? (
        <Carregando />
      ) : periodos.data.length === 0 ? (
        <Card>
          <Vazio icone={CalendarRange} titulo="Nenhum período cadastrado">
            Crie o primeiro período e marque-o como atual para abrir a rematrícula.
          </Vazio>
        </Card>
      ) : (
        <Tabela colunas={['Período', 'Janela de rematrícula', 'Limite por aluno', 'Situação', { rotulo: '', alinhar: 'direita' }]}>
          {periodos.data.map((p) => (
            <tr key={p.codigo}>
              <Td>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{p.codigo}</span>
                  {p.atual && <Badge tom="marca">Atual</Badge>}
                </div>
              </Td>
              <Td className="text-slate-600">
                {dataHora(p.inicioRematricula)} → {dataHora(p.fimRematricula)}
              </Td>
              <Td className="text-slate-600">{p.cargaHorariaMaxima ? `${p.cargaHorariaMaxima}h` : 'Sem limite'}</Td>
              <Td>
                <SituacaoJanelaBadge situacao={p.situacaoJanela} />
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  {!p.atual && (
                    <Button
                      variante="ghost"
                      tamanho="sm"
                      icone={Star}
                      carregando={tornarAtual.isPending && tornarAtual.variables?.id === p.codigo}
                      onClick={() => tornarAtual.mutate({ id: p.codigo, dados: { atual: true } })}
                    >
                      Tornar atual
                    </Button>
                  )}
                  <Button variante="ghost" tamanho="sm" icone={Pencil} onClick={() => setEditando(p)}>
                    Editar
                  </Button>
                  <BotaoConfirmar
                    rotulo="Excluir"
                    icone={Trash2}
                    pergunta="Excluir?"
                    carregando={excluir.isPending && excluir.variables === p.codigo}
                    onConfirmar={() => excluir.mutate(p.codigo)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal
        aberto={editando !== null}
        titulo={editando === 'novo' ? 'Novo período letivo' : `Editar ${editando?.codigo ?? ''}`}
        onFechar={() => setEditando(null)}
      >
        {editando !== null && <FormPeriodo periodo={editando === 'novo' ? null : editando} onFechar={() => setEditando(null)} />}
      </Modal>
    </div>
  )
}

function FormPeriodo({ periodo, onFechar }: { periodo: PeriodoLetivo | null; onFechar: () => void }) {
  const [codigo, setCodigo] = useState(periodo?.codigo ?? '')
  const [inicio, setInicio] = useState(periodo ? paraInputDataHora(periodo.inicioRematricula) : '')
  const [fim, setFim] = useState(periodo ? paraInputDataHora(periodo.fimRematricula) : '')
  const [atual, setAtual] = useState(periodo?.atual ?? true)
  const [limite, setLimite] = useState(periodo?.cargaHorariaMaxima ? String(periodo.cargaHorariaMaxima) : '')

  const salvar = useAcao(
    () => {
      const dados = {
        inicioRematricula: deInputDataHora(inicio),
        fimRematricula: deInputDataHora(fim),
        cargaHorariaMaxima: limite ? Number(limite) : null,
        atual,
      }
      return periodo ? rest.atualizar('/periodos')({ id: periodo.codigo, dados }) : rest.criar('/periodos')({ codigo, ...dados })
    },
    { sucesso: periodo ? 'Período atualizado' : 'Período criado', invalida: ['periodos', 'turmas'] },
  )

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <Campo rotulo="Código" htmlFor="codigo" dica="Ano e semestre, ex.: 2026.1">
        <input id="codigo" required value={codigo} disabled={!!periodo} onChange={(e) => setCodigo(e.target.value)} placeholder="2026.1" className={classeInput} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Abertura da rematrícula" htmlFor="inicio">
          <input id="inicio" type="datetime-local" required value={inicio} onChange={(e) => setInicio(e.target.value)} className={classeInput} />
        </Campo>
        <Campo rotulo="Encerramento" htmlFor="fim">
          <input id="fim" type="datetime-local" required value={fim} onChange={(e) => setFim(e.target.value)} className={classeInput} />
        </Campo>
      </div>
      <Campo rotulo="Carga horária máxima por aluno (horas)" htmlFor="limite" dica="Soma das disciplinas que cada aluno pode cursar no período. Deixe vazio para não limitar.">
        <input id="limite" type="number" min={1} max={2000} step={1} inputMode="numeric" value={limite} onChange={(e) => setLimite(e.target.value)} placeholder="Sem limite" className={classeInput} />
      </Campo>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={atual} onChange={(e) => setAtual(e.target.checked)} className="size-4 rounded border-slate-300 text-brand-700" />
        Período atual (é nele que acontece a rematrícula)
      </label>
    </FormularioModal>
  )
}
