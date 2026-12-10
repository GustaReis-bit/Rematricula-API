import { CalendarDays, FileText } from 'lucide-react'
import { Link } from 'react-router'
import { Card, Vazio } from '../../components/ui'
import { DIAS, DIA_LABEL } from '../../lib/format'
import type { Matricula } from '../../lib/types'

/** Grade semanal do aluno no período escolhido. */
export function MinhaGrade({
  matriculas,
  periodo,
  limite,
}: {
  matriculas: Matricula[]
  periodo: string
  /** Carga horária máxima do período, quando houver */
  limite?: number | null
}) {
  const cargaTotal = matriculas.reduce((soma, m) => soma + m.turma.disciplina.cargaHoraria, 0)
  const dias = DIAS.map((dia) => ({
    dia,
    aulas: matriculas.filter((m) => m.turma.diaSemana === dia).sort((a, b) => a.turma.horaInicio.localeCompare(b.turma.horaInicio)),
  })).filter((d) => d.aulas.length > 0)

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">Minha grade · {periodo}</h2>
          <p className="text-sm text-slate-500">
            {matriculas.length} disciplina{matriculas.length === 1 ? '' : 's'} · {cargaTotal}h{limite ? ` (limite ${limite}h)` : ''}
          </p>
        </div>
        {matriculas.length > 0 && <LinkComprovante periodo={periodo} />}
      </div>

      {dias.length === 0 ? (
        <Vazio icone={CalendarDays} titulo="Nenhuma disciplina ainda">
          Escolha uma turma ao lado e clique em Matricular.
        </Vazio>
      ) : (
        <ul className="divide-y divide-slate-100">
          {dias.map(({ dia, aulas }) => (
            <li key={dia} className="px-5 py-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{DIA_LABEL[dia]}</p>
              <ul className="space-y-2">
                {aulas.map((m) => (
                  <li key={m.id} className="flex items-start gap-3">
                    <span className="mt-0.5 w-24 shrink-0 font-mono text-xs text-slate-500">
                      {m.turma.horaInicio}–{m.turma.horaFim}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{m.turma.disciplina.nome}</p>
                      <p className="text-xs text-slate-500">
                        {m.turma.disciplina.codigo} · {m.turma.professor}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** Leva ao comprovante de matrícula do período. */
export function LinkComprovante({ periodo }: { periodo: string }) {
  return (
    <Link
      to={`/aluno/comprovante?periodo=${encodeURIComponent(periodo)}`}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-brand-700 hover:bg-brand-50"
    >
      <FileText className="size-4" />
      Comprovante
    </Link>
  )
}
