import { Moon, Sun } from 'lucide-react'
import { escolherTema, useTema } from '../lib/tema'
import { Button } from './ui'

/** Alterna entre claro e escuro. Mostra o ícone do tema para o qual vai mudar. */
export function BotaoTema() {
  const tema = useTema()
  const proximo = tema === 'escuro' ? 'claro' : 'escuro'
  const rotulo = proximo === 'escuro' ? 'Ativar modo escuro' : 'Ativar modo claro'
  return (
    <Button variante="ghost" tamanho="sm" icone={proximo === 'escuro' ? Moon : Sun} onClick={() => escolherTema(proximo)} title={rotulo} aria-label={rotulo} />
  )
}
