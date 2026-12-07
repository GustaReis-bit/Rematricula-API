import { ArrowRight, CalendarRange, ClipboardCheck, Download, Library, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Badge, Button, Card, Carregando, Erro } from '../../components/ui'
import { useAlunos, useMatriculas, useTurmas } from '../../hooks/useAdmin'
import { usePeriodoAtual } from '../../hooks/useAluno'
import { baixarCsv, csvDeMatriculas } from '../../lib/csv'
import { dataHora } from '../../lib/format'
import { SituacaoJanelaBadge } from './PeriodosPage'

export function DashboardPage() {
  const atual = usePeriodoAtual()
  const codigo = atual.data?.periodo?.codigo
  const alunos = useAlunos({ porPagina: 1 }) // só o total interessa aqui
  const turmas = useTurmas({ periodoLetivo: codigo })
  const matriculas = useMatriculas({ periodoLetivo: codigo }, codigo !== undefined)

  const queries = [atual, alunos, turmas]
  const erro = queries.find((q) => q.error)?.error
  if (erro) return <Erro mensagem={erro.message} onTentarNovamente={() => queries.forEach((q) => q.refetch())} />
  if (queries.some((q) => q.isPending)) return <Carregando />

  const periodo = atual.data!.periodo
  const turmasPeriodo = codigo ? turmas.data! : []
  const lotadas = turmasPeriodo.filter((t) => (t.vagasDisponiveis ?? 0) === 0).length
  const doPeriodo = matriculas.data ?? []
  const aguardando = doPeriodo.filter((m) => m.situacao === 'MATRICULADO').length
  const maisProcuradas = [...turmasPeriodo]
    .sort((a, b) => (b.matriculados ?? 0) / b.vagas - (a.matriculados ?? 0) / a.vagas)
    .slice(0, 5)

  const cards: { icone: LucideIcon; rotulo: string; valor: number; detalhe: string; to: string }[] = [
    { icone: Users, rotulo: 'Alunos', valor: alunos.data!.total, detalhe: 'cadastrados', to: '/admin/alunos' },
    { icone: Library, rotulo: 'Turmas', valor: turmasPeriodo.length, detalhe: `${lotadas} lotada(s)`, to: '/admin/turmas' },
    { icone: ClipboardCheck, rotulo: 'Matrículas', valor: doPeriodo.length, detalhe: `${aguardando} aguardando resultado`, to: '/admin/turmas' },
  ]

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Painel"
        descricao="Visão geral da rematrícula."
        acoes={
          codigo &&
          doPeriodo.length > 0 && (
            <Button variante="secondary" icone={Download} onClick={() => baixarCsv(`matriculas-${codigo}.csv`, csvDeMatriculas(doPeriodo))}>
              Exportar matrículas de {codigo} (CSV)
            </Button>
          )
        }
      />

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="rounded-lg bg-brand-50 p-2.5">
            <CalendarRange className="size-6 text-brand-600" />
          </div>
          {periodo ? (
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-slate-900">Período atual: {periodo.codigo}</p>
                <SituacaoJanelaBadge situacao={periodo.situacaoJanela} />
              </div>
              <p className="text-sm text-slate-500">
                Rematrícula de {dataHora(periodo.inicioRematricula)} até {dataHora(periodo.fimRematricula)}
              </p>
            </div>
          ) : (
            <div>
              <p className="font-semibold text-slate-900">Nenhum período atual definido</p>
              <p className="text-sm text-slate-500">Os alunos não conseguem se matricular até você abrir um período.</p>
            </div>
          )}
        </div>
        <Link to="/admin/periodos" className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          Gerenciar períodos <ArrowRight className="size-4" />
        </Link>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ icone: Icone, rotulo, valor, detalhe, to }) => (
          <Link key={rotulo} to={to}>
            <Card className="p-5 transition hover:ring-brand-300">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{rotulo}</p>
                <Icone className="size-5 text-slate-400" />
              </div>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{valor}</p>
              <p className="text-xs text-slate-500">{detalhe}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Turmas mais procuradas{codigo ? ` · ${codigo}` : ''}</h2>
        </div>
        {maisProcuradas.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">Nenhuma turma no período atual.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {maisProcuradas.map((t) => {
              const pct = Math.round(((t.matriculados ?? 0) / t.vagas) * 100)
              return (
                <li key={t.id}>
                  <Link to={`/admin/turmas/${t.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                    <Badge tom="marca">{t.disciplina.codigo}</Badge>
                    <span className="flex-1 truncate text-sm text-slate-800">{t.disciplina.nome}</span>
                    <span className="w-24 text-right text-xs text-slate-500">
                      {t.matriculados}/{t.vagas} vagas
                    </span>
                    <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 sm:block">
                      <div className={`h-full rounded-full ${pct >= 100 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
