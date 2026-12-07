/** Resposta das listas paginadas da API. */
export interface Pagina<T> {
  itens: T[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

/** "21–40 de 57": quais itens a página mostra. */
export function faixaDaPagina({ pagina, porPagina, total, itens }: Pick<Pagina<unknown>, 'pagina' | 'porPagina' | 'total' | 'itens'>) {
  if (itens.length === 0) return `0 de ${total}`
  const inicio = (pagina - 1) * porPagina + 1
  return `${inicio}–${inicio + itens.length - 1} de ${total}`
}

/** Lê o número da página da URL; qualquer coisa inválida vira 1. */
export function lerPagina(valor: string | null) {
  const n = Number(valor)
  return Number.isInteger(n) && n >= 1 ? n : 1
}
