import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { Card } from './ui'

/** Tabela com cabeçalho padrão. As linhas vêm como children (<tr>...). */
export function Tabela({ colunas, children }: { colunas: (string | { rotulo: string; alinhar?: 'direita' })[]; children: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      {/* Focável: no celular a tabela rola para o lado, e quem usa teclado precisa conseguir rolar também */}
      <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-brand-600" tabIndex={0}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              {colunas.map((c, i) => {
                const col = typeof c === 'string' ? { rotulo: c } : c
                return (
                  <th key={i} scope="col" className={cx('px-4 py-3 font-medium', col.alinhar === 'direita' && 'text-right')}>
                    {col.rotulo || <span className="sr-only">Ações</span>}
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
