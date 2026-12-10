import { BookOpen, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Carregando, Erro, Vazio } from '../../components/ui'
import {
  useAlunoLogado,
  useCancelarMatricula,
  useEntrarNaEspera,
  useMatricular,
  useMinhasEsperas,
  useMinhasMatriculas,
  useSairDaEspera,
  usePeriodoAtual,
  usePrerequisitos,
  useTurmasDoCurso,
} from '../../hooks/useAluno'
import { avaliarTurma, type StatusTurma } from '../../lib/elegibilidade'
import { ordenarPeriodos, periodoExtenso } from '../../lib/format'
import { AvisoRematricula } from './AvisoRematricula'
import { MinhaGrade } from './MinhaGrade'
import { TurmaCard } from './TurmaCard'
import { useTituloDaPagina } from '../../hooks/useTituloDaPagina'

/** Ordem na lista: primeiro o que o aluno já tem, depois o que pode escolher, depois o resto. */
const PRIORIDADE: Record<StatusTurma['tipo'], number> = {
  matriculado: 0,
  'na-espera': 1,
  disponivel: 2,
  'sem-vagas': 3,
  choque: 4,
  limite: 5,
  prerequisito: 6,
  'cursando-outra': 7,
  fechado: 8,
  'ja-cursou': 9,
  aprovado: 10,
}

export function RematriculaPage() {
  useTituloDaPagina('Rematrícula')
  const aluno = useAlunoLogado()
  const turmas = useTurmasDoCurso(aluno.data?.curso.id)
  const matriculas = useMinhasMatriculas()
  const prerequisitos = usePrerequisitos()
  const periodoAtual = usePeriodoAtual()
  const matricular = useMatricular()
  const cancelar = useCancelarMatricula()
  const esperas = useMinhasEsperas()
  const entrarNaEspera = useEntrarNaEspera()
  const sairDaEspera = useSairDaEspera()

  const [periodoEscolhido, setPeriodoEscolhido] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [soDisponiveis, setSoDisponiveis] = useState(false)

  const codigoAtual = periodoAtual.data?.periodo?.codigo ?? null
  const cargaHorariaMaxima = periodoAtual.data?.periodo?.cargaHorariaMaxima ?? null
  const janela = useMemo(
    () => ({ periodo: codigoAtual, aberta: periodoAtual.data?.rematriculaAberta ?? false, cargaHorariaMaxima }),
    [codigoAtual, periodoAtual.data?.rematriculaAberta, cargaHorariaMaxima],
  )
  // O período da rematrícula aparece mesmo sem turmas cadastradas ainda
  const periodos = useMemo(
    () => ordenarPeriodos([...(turmas.data ?? []).map((t) => t.periodoLetivo), ...(codigoAtual ? [codigoAtual] : [])]),
    [turmas.data, codigoAtual],
  )
  const periodo = periodoEscolhido ?? codigoAtual ?? periodos[0]

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (turmas.data ?? [])
      .filter((t) => t.periodoLetivo === periodo)
      .map((turma) => ({ turma, status: avaliarTurma(turma, matriculas.data ?? [], prerequisitos.data ?? [], janela, esperas.data) }))
      .filter(({ turma }) => !termo || `${turma.disciplina.codigo} ${turma.disciplina.nome} ${turma.professor}`.toLowerCase().includes(termo))
      .filter(({ status }) => !soDisponiveis || ['disponivel', 'matriculado', 'na-espera'].includes(status.tipo))
      .sort((a, b) => PRIORIDADE[a.status.tipo] - PRIORIDADE[b.status.tipo] || a.turma.disciplina.codigo.localeCompare(b.turma.disciplina.codigo))
  }, [turmas.data, matriculas.data, prerequisitos.data, janela, esperas.data, periodo, busca, soDisponiveis])

  const grade = (matriculas.data ?? []).filter((m) => m.situacao === 'MATRICULADO' && m.turma.periodoLetivo === periodo)

  const queries = [aluno, turmas, matriculas, prerequisitos, periodoAtual, esperas]
  const erro = queries.find((q) => q.error)?.error
  if (erro) return <Erro mensagem={erro.message} onTentarNovamente={() => queries.forEach((q) => q.refetch())} />
  if (queries.some((q) => q.isPending)) return <Carregando texto="Carregando turmas..." />

  if (periodos.length === 0) {
    return (
      <Vazio icone={BookOpen} titulo="Nenhuma turma aberta">
        Ainda não há turmas cadastradas para o curso {aluno.data?.curso.nome}.
      </Vazio>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-600">{aluno.data?.curso.nome}</p>
          <h1 className="text-2xl font-semibold text-slate-900">Rematrícula</h1>
          <p className="text-sm text-slate-500">{periodoExtenso(periodo)}</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Período
          <select
            value={periodo}
            onChange={(e) => setPeriodoEscolhido(e.target.value)}
            className="rounded-lg border-0 py-1.5 pl-3 pr-8 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-600"
          >
            {periodos.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      {periodoAtual.data && <AvisoRematricula atual={periodoAtual.data} periodoVisto={periodo} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <h2 className="sr-only">Turmas de {periodo}</h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por código, disciplina ou professor"
                aria-label="Buscar turmas por código, disciplina ou professor"
                className="block w-full rounded-lg border-0 py-2 pl-9 pr-3 text-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={soDisponiveis}
                onChange={(e) => setSoDisponiveis(e.target.checked)}
                className="size-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
              />
              Só o que posso cursar
            </label>
          </div>

          {lista.length === 0 ? (
            <Vazio icone={Search} titulo="Nenhuma turma encontrada">
              {busca || soDisponiveis ? 'Ajuste a busca ou desmarque o filtro.' : `Ainda não há turmas cadastradas para ${periodo}.`}
            </Vazio>
          ) : (
            <div className="space-y-3">
              {lista.map(({ turma, status }) => (
                <TurmaCard
                  key={turma.id}
                  turma={turma}
                  status={status}
                  onMatricular={() => matricular.mutate(turma)}
                  onCancelar={() => {
                    if (status.tipo === 'matriculado') cancelar.mutate(status.matricula)
                  }}
                  onEntrarNaEspera={() => entrarNaEspera.mutate(turma)}
                  onSairDaEspera={() => sairDaEspera.mutate(turma)}
                  matriculando={matricular.isPending && matricular.variables?.id === turma.id}
                  cancelando={cancelar.isPending && cancelar.variables?.turma.id === turma.id}
                  mexendoNaFila={
                    (entrarNaEspera.isPending && entrarNaEspera.variables?.id === turma.id) ||
                    (sairDaEspera.isPending && sairDaEspera.variables?.id === turma.id)
                  }
                />
              ))}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <MinhaGrade matriculas={grade} periodo={periodo} limite={periodo === codigoAtual ? cargaHorariaMaxima : null} />
        </aside>
      </div>
    </div>
  )
}
