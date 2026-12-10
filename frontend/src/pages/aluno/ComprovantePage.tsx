import { ArrowLeft, FileText, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Logo } from '../../components/Logo'
import { Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { useAlunoLogado, useMinhasMatriculas, usePeriodoAtual } from '../../hooks/useAluno'
import { montarComprovante, periodoPadrao, periodosComMatricula } from '../../lib/comprovante'
import { dataHora, horario, periodoExtenso, SITUACAO_LABEL } from '../../lib/format'
import type { Aluno, Matricula } from '../../lib/types'

/**
 * Comprovante de matrícula de um período, pronto para imprimir.
 * O PDF sai do próprio navegador: na janela de impressão, o destino "Salvar como PDF".
 */
export function ComprovantePage() {
  const aluno = useAlunoLogado()
  const matriculas = useMinhasMatriculas()
  const periodoAtual = usePeriodoAtual()
  const [params, setParams] = useSearchParams()
  // A hora de emissão fica fixa enquanto a página está aberta
  const [emitidoEm] = useState(() => new Date().toISOString())

  const todas = matriculas.data ?? []
  const periodo = params.get('periodo') ?? periodoPadrao(todas, periodoAtual.data?.periodo?.codigo ?? null)

  // O título da página vira o nome sugerido para o PDF
  useEffect(() => {
    if (!aluno.data || !periodo) return
    const anterior = document.title
    document.title = `Comprovante de matrícula ${periodo} - RA ${aluno.data.ra}`
    return () => {
      document.title = anterior
    }
  }, [aluno.data, periodo])

  const queries = [aluno, matriculas, periodoAtual]
  const erro = queries.find((q) => q.error)?.error
  if (erro) return <Erro mensagem={erro.message} onTentarNovamente={() => queries.forEach((q) => q.refetch())} />
  if (queries.some((q) => q.isPending)) return <Carregando texto="Carregando comprovante..." />

  const periodos = periodosComMatricula(todas)
  const { itens, cargaTotal } = montarComprovante(todas, periodo ?? '')

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div>
          <Link to="/aluno/historico" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-4" />
            Histórico
          </Link>
          <h1 className="text-2xl font-semibold text-slate-900">Comprovante de matrícula</h1>
          <p className="text-sm text-slate-500">
            Para salvar em PDF, clique em Imprimir e escolha <strong>Salvar como PDF</strong> no destino.
          </p>
        </div>
        {periodos.length > 0 && (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Período
              <select
                value={periodo ?? ''}
                onChange={(e) => setParams({ periodo: e.target.value }, { replace: true })}
                className="rounded-lg border-0 py-1.5 pl-3 pr-8 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-600"
              >
                {periodo && !periodos.includes(periodo) && <option value={periodo}>{periodo}</option>}
                {periodos.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <Button icone={Printer} onClick={() => window.print()} disabled={itens.length === 0}>
              Imprimir / Salvar PDF
            </Button>
          </div>
        )}
      </div>

      {itens.length === 0 || !periodo || !aluno.data ? (
        <Card>
          <Vazio icone={FileText} titulo="Nenhuma matrícula para comprovar">
            {periodos.length === 0 ? (
              <>
                Faça a sua rematrícula primeiro.{' '}
                <Link to="/aluno/rematricula" className="font-medium text-brand-700 hover:underline">
                  Ir para a rematrícula
                </Link>
              </>
            ) : (
              `Você não tem matrícula em ${periodo}. Escolha outro período.`
            )}
          </Vazio>
        </Card>
      ) : (
        <Documento aluno={aluno.data} periodo={periodo} itens={itens} cargaTotal={cargaTotal} emitidoEm={emitidoEm} />
      )}
    </div>
  )
}

/** A folha do comprovante: o que aparece na impressão. */
function Documento({
  aluno,
  periodo,
  itens,
  cargaTotal,
  emitidoEm,
}: {
  aluno: Aluno
  periodo: string
  itens: Matricula[]
  cargaTotal: number
  emitidoEm: string
}) {
  const dados = [
    { rotulo: 'Aluno', valor: aluno.usuario.nome },
    { rotulo: 'RA', valor: aluno.ra },
    { rotulo: 'Curso', valor: `${aluno.curso.nome} (${aluno.curso.sigla})` },
    { rotulo: 'Período letivo', valor: `${periodo} · ${periodoExtenso(periodo)}` },
  ]

  return (
    <Card className="mx-auto max-w-4xl p-8 sm:p-10 print:max-w-none print:p-0 print:shadow-none print:ring-0">
      <header className="flex items-start justify-between gap-6 border-b-2 border-brand-800 pb-5">
        <Logo />
        <div className="text-right">
          <h2 className="text-xl font-semibold text-slate-900">Comprovante de matrícula</h2>
          <p className="text-sm text-slate-500">{periodoExtenso(periodo)}</p>
        </div>
      </header>

      <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
        {dados.map(({ rotulo, valor }) => (
          <div key={rotulo}>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{rotulo}</dt>
            <dd className="text-sm font-medium text-slate-900">{valor}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-6 text-sm text-slate-700">
        Declaramos que o(a) aluno(a) acima tem matrícula nas disciplinas abaixo no período letivo {periodo}.
      </p>

      {/* Focável: no celular a tabela rola para o lado, e quem usa teclado precisa conseguir rolar também */}
      <div className="mt-4 overflow-x-auto focus-visible:outline-2 focus-visible:outline-brand-600" tabIndex={0} aria-label={`Disciplinas de ${periodo}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-4 font-medium">Código</th>
              <th className="py-2 pr-4 font-medium">Disciplina</th>
              <th className="py-2 pr-4 font-medium">Professor</th>
              <th className="py-2 pr-4 font-medium">Horário</th>
              <th className="py-2 pr-4 text-right font-medium">Carga</th>
              <th className="py-2 font-medium">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {itens.map((m) => (
              <tr key={m.id} className="break-inside-avoid">
                <td className="py-2 pr-4 font-mono text-xs text-slate-600">{m.turma.disciplina.codigo}</td>
                <td className="py-2 pr-4 font-medium text-slate-900">{m.turma.disciplina.nome}</td>
                <td className="py-2 pr-4 text-slate-700">{m.turma.professor}</td>
                <td className="whitespace-nowrap py-2 pr-4 text-slate-700">{horario(m.turma)}</td>
                <td className="py-2 pr-4 text-right text-slate-700">{m.turma.disciplina.cargaHoraria}h</td>
                <td className="py-2 text-slate-700">{SITUACAO_LABEL[m.situacao]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-300 font-semibold text-slate-900">
              <td colSpan={4} className="py-2 pr-4">
                Total: {itens.length} disciplina{itens.length === 1 ? '' : 's'}
              </td>
              <td className="py-2 pr-4 text-right">{cargaTotal}h</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500">
        Documento gerado pelo sistema de Rematrícula em {dataHora(emitidoEm)}.
      </footer>
    </Card>
  )
}
