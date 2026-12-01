import { Save } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import { Button } from './ui'

/** Rótulo + campo + dica opcional. */
export function Campo({ rotulo, htmlFor, dica, children }: { rotulo: string; htmlFor: string; dica?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
        {rotulo}
      </label>
      {children}
      {dica && <p className="mt-1 text-xs text-slate-500">{dica}</p>}
    </div>
  )
}

/** Formulário padrão dos modais: campos, erro da API e botões Cancelar/Salvar. */
export function FormularioModal({
  onSubmit,
  onCancelar,
  salvando,
  erro,
  rotuloSalvar = 'Salvar',
  children,
}: {
  onSubmit: () => void
  onCancelar: () => void
  salvando: boolean
  erro?: string | null
  rotuloSalvar?: string
  children: ReactNode
}) {
  function enviar(e: FormEvent) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {children}
      {erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variante="secondary" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" icone={Save} carregando={salvando}>
          {rotuloSalvar}
        </Button>
      </div>
    </form>
  )
}
