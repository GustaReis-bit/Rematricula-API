import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { Card } from './ui'

/** Tabela com cabeçalho padrão. As linhas vêm como children (<tr>...). */
export function Tabela({ colunas, children }: { colunas: (string | { rotulo: string; alinhar?: 'direita' })[]; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              {colunas.map((c, i) => {
                const col = typeof c === 'string' ? { rotulo: c } : c
                return (
                  <th key={i} className={cx('px-4 py-3 font-medium', col.alinhar === 'direita' && 'text-right')}>
                    {col.rotulo}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
      </div>
    </Card>
  )
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cx('px-4 py-3 align-middle', className)}>{children}</td>
}
