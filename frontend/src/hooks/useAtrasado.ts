import { useEffect, useState } from 'react'

/** Devolve o valor só depois de ele ficar parado por `ms`: a busca não vai à API a cada tecla. */
export function useAtrasado<T>(valor: T, ms = 300): T {
  const [atrasado, setAtrasado] = useState(valor)
  useEffect(() => {
    const id = setTimeout(() => setAtrasado(valor), ms)
    return () => clearTimeout(id)
  }, [valor, ms])
  return atrasado
}
