import { ChevronLeft, ChevronRight } from 'lucide-react'
import { faixaDaPagina, type Pagina } from '../lib/paginacao'
import { Button } from './ui'

/** Rodapé das listas paginadas: "21–40 de 57" e os botões Anterior/Próxima. */
export function Paginacao({ pagina, onMudar }: { pagina: Pagina<unknown>; onMudar: (pagina: number) => void }) {
  if (pagina.totalPaginas <= 1 && pagina.pagina === 1) return null
  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-3 text-sm text-slate-600">
      <p>{faixaDaPagina(pagina)}</p>
      <div className="flex items-center gap-2">
        <Button variante="secondary" tamanho="sm" icone={ChevronLeft} disabled={pagina.pagina <= 1} onClick={() => onMudar(pagina.pagina - 1)}>
          Anterior
        </Button>
        <span className="tabular-nums">
          {pagina.pagina} / {Math.max(pagina.totalPaginas, 1)}
        </span>
        <Button variante="secondary" tamanho="sm" disabled={pagina.pagina >= pagina.totalPaginas} onClick={() => onMudar(pagina.pagina + 1)}>
          Próxima
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  )
}
