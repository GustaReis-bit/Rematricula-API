import { Award, BookOpenCheck, Clock, History, X, XCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge, BotaoConfirmar, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { useCancelarMatricula, useMinhasMatriculas, usePeriodoAtual } from '../../hooks/useAluno'
import { podeMexerNoPeriodo, type JanelaRematricula } from '../../lib/elegibilidade'
import { data, horario, ordenarPeriodos, periodoExtenso, SITUACAO_LABEL } from '../../lib/format'
import type { Matricula, SituacaoMatricula } from '../../lib/types'
import { LinkComprovante } from './MinhaGrade'
import { useTituloDaPagina } from '../../hooks/useTituloDaPagina'

const TOM_SITUACAO: Record<SituacaoMatricula, 'info' | 'sucesso' | 'perigo'> = {
  MATRICULADO: 'info',
  APROVADO: 'sucesso',
  REPROVADO: 'perigo',
}

export function HistoricoPage() {
  useTituloDaPagina('Histórico')
  const matriculas = useMinhasMatriculas()
  const cancelar = useCancelarMatricula()
  const periodoAtual = usePeriodoAtual()
  const janela: JanelaRematricula = {
    periodo: periodoAtual.data?.periodo?.codigo ?? null,
    aberta: periodoAtual.data?.rematriculaAberta ?? false,
  }

  if (matriculas.error) return <Erro mensagem={matriculas.error.message} onTentarNovamente={() => matriculas.refetch()} />
  if (matriculas.isPending) return <Carregando texto="Carregando histórico..." />

  const todas = matriculas.data
  const aprovadas = todas.filter((m) => m.situacao === 'APROVADO')
  const resumo: { icone: LucideIcon; rotulo: string; valor: string | number }[] = [
    { icone: Award, rotulo: 'Disciplinas aprovadas', valor: aprovadas.length },
    { icone: Clock, rotulo: 'Carga horária concluída', valor: `${aprovadas.reduce((s, m) => s + m.turma.disciplina.cargaHoraria, 0)}h` },
    { icone: BookOpenCheck, rotulo: 'Cursando agora', valor: todas.filter((m) => m.situacao === 'MATRICULADO').length },
    { icone: XCircle, rotulo: 'Reprovações', valor: todas.filter((m) => m.situacao === 'REPROVADO').length },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Histórico</h1>
        <p className="text-sm text-slate-500">Todas as suas matrículas, por período letivo.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {resumo.map(({ icone: Icone, rotulo, valor }) => (
          <Card key={rotulo} className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-brand-50 p-2">
              <Icone className="size-5 text-brand-600" />
            </div>
            <div>
              <p className="text-xl font-semibold text-slate-900">{valor}</p>
              <p className="text-xs text-slate-500">{rotulo}</p>
            </div>
          </Card>
        ))}
      </div>

      {todas.length === 0 ? (
        <Card>
          <Vazio icone={History} titulo="Nenhuma matrícula ainda">
            Suas matrículas vão aparecer aqui depois da rematrícula.
          </Vazio>
        </Card>
      ) : (
        ordenarPeriodos(todas.map((m) => m.turma.periodoLetivo)).map((periodo) => (
          <Periodo
            key={periodo}
            periodo={periodo}
            matriculas={todas.filter((m) => m.turma.periodoLetivo === periodo)}
            podeCancelar={podeMexerNoPeriodo(periodo, janela)}
            onCancelar={(m) => cancelar.mutate(m)}
            cancelandoId={cancelar.isPending ? cancelar.variables?.id : undefined}
          />
        ))
      )}
    </div>
  )
}

function Periodo({
  periodo,
  matriculas,
  podeCancelar,
  onCancelar,
  cancelandoId,
}: {
  periodo: string
  matriculas: Matricula[]
  podeCancelar: boolean
  onCancelar: (m: Matricula) => void
  cancelandoId?: number
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-semibold text-slate-900">{periodo}</h2>
          <span className="text-sm text-slate-500">{periodoExtenso(periodo)}</span>
        </div>
        <LinkComprovante periodo={periodo} />
      </div>
      {/* Focável: no celular a tabela rola para o lado, e quem usa teclado precisa conseguir rolar também */}
      <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-brand-600" tabIndex={0} aria-label={`Disciplinas de ${periodo}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-5 py-2 font-medium">Disciplina</th>
              <th scope="col" className="px-5 py-2 font-medium">Turma</th>
              <th scope="col" className="px-5 py-2 font-medium">Carga</th>
              <th scope="col" className="px-5 py-2 font-medium">Matrícula</th>
              <th scope="col" className="px-5 py-2 font-medium">Situação</th>
              <th scope="col" className="px-5 py-2">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matriculas.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-slate-900">{m.turma.disciplina.nome}</p>
                  <p className="text-xs text-slate-500">{m.turma.disciplina.codigo}</p>
                </td>
                <td className="px-5 py-3 text-slate-600">
                  <p>{m.turma.professor}</p>
                  <p className="text-xs text-slate-500">{horario(m.turma)}</p>
                </td>
                <td className="px-5 py-3 text-slate-600">{m.turma.disciplina.cargaHoraria}h</td>
                <td className="px-5 py-3 text-slate-600">{data(m.dataMatricula)}</td>
                <td className="px-5 py-3">
                  <Badge tom={TOM_SITUACAO[m.situacao]}>{SITUACAO_LABEL[m.situacao]}</Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  {m.situacao === 'MATRICULADO' && podeCancelar && (
                    <BotaoConfirmar
                      rotulo="Cancelar"
                      icone={X}
                      pergunta="Cancelar?"
                      onConfirmar={() => onCancelar(m)}
                      carregando={cancelandoId === m.id}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
