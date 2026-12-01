import { CalendarClock, CalendarX, CircleCheck, Eye } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../../lib/cx'
import { dataHora } from '../../lib/format'
import type { PeriodoAtual } from '../../lib/types'

type Tom = 'aberto' | 'aviso' | 'neutro'

const ESTILO: Record<Tom, string> = {
  aberto: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  aviso: 'bg-amber-50 text-amber-800 ring-amber-200',
  neutro: 'bg-slate-100 text-slate-700 ring-slate-200',
}

/** Faixa no topo da rematrícula dizendo se o aluno pode se matricular no período que está vendo. */
export function AvisoRematricula({ atual, periodoVisto }: { atual: PeriodoAtual; periodoVisto: string }) {
  const { periodo } = atual
  let tom: Tom
  let icone: LucideIcon
  let texto: string

  if (!periodo) {
    tom = 'aviso'
    icone = CalendarX
    texto = 'A secretaria ainda não abriu nenhum período de rematrícula. As turmas abaixo são só para consulta.'
  } else if (periodoVisto !== periodo.codigo) {
    tom = 'neutro'
    icone = Eye
    texto = `Você está vendo ${periodoVisto}, que é só para consulta. A rematrícula é do período ${periodo.codigo}.`
  } else if (atual.rematriculaAberta) {
    tom = 'aberto'
    icone = CircleCheck
    texto = `Rematrícula aberta até ${dataHora(periodo.fimRematricula)}.`
  } else if (periodo.situacaoJanela === 'AGUARDANDO') {
    tom = 'aviso'
    icone = CalendarClock
    texto = `A rematrícula de ${periodo.codigo} abre em ${dataHora(periodo.inicioRematricula)}.`
  } else {
    tom = 'neutro'
    icone = CalendarX
    texto = `A rematrícula de ${periodo.codigo} foi encerrada em ${dataHora(periodo.fimRematricula)}.`
  }

  const Icone = icone
  return (
    <div role="status" className={cx('flex items-center gap-3 rounded-xl px-4 py-3 text-sm ring-1 ring-inset', ESTILO[tom])}>
      <Icone className="size-5 shrink-0" />
      {texto}
    </div>
  )
}
