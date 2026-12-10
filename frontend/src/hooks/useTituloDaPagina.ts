import { useEffect } from 'react'

/** Título da aba do navegador: é o que o leitor de tela anuncia ao trocar de página, e o que aparece no histórico. */
export function useTituloDaPagina(titulo: string) {
  useEffect(() => {
    document.title = `${titulo} · Rematrícula`
  }, [titulo])
}
