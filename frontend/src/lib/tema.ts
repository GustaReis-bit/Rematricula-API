import { useSyncExternalStore } from 'react'

/**
 * Tema claro/escuro. Sem escolha salva, segue o sistema operacional;
 * ao clicar no botão, a escolha fica salva neste navegador.
 * O index.html aplica o tema antes de a página aparecer, para não piscar em branco.
 */
export type Tema = 'claro' | 'escuro'

const CHAVE = 'tema'
const sistema = () => window.matchMedia('(prefers-color-scheme: dark)')

export function lerEscolha(): Tema | null {
  try {
    const salvo = localStorage.getItem(CHAVE)
    return salvo === 'claro' || salvo === 'escuro' ? salvo : null
  } catch {
    return null // navegação privada sem localStorage: segue o sistema
  }
}

/** Escolha salva ou, sem ela, o tema do sistema. */
export const temaEfetivo = (escolha: Tema | null, sistemaEscuro: boolean): Tema => escolha ?? (sistemaEscuro ? 'escuro' : 'claro')

// A escolha fica também em memória: sem localStorage, vale até recarregar a página
let escolha: Tema | null = null
let carregou = false
const ouvintes = new Set<() => void>()

export function temaAtual(): Tema {
  if (!carregou) {
    escolha = lerEscolha()
    carregou = true
  }
  return temaEfetivo(escolha, sistema().matches)
}

function aplicar() {
  document.documentElement.classList.toggle('dark', temaAtual() === 'escuro')
  ouvintes.forEach((avisar) => avisar())
}

export function escolherTema(tema: Tema) {
  escolha = tema
  carregou = true
  try {
    localStorage.setItem(CHAVE, tema)
  } catch {
    // sem localStorage (ex.: bloqueado pelo navegador): fica só em memória
  }
  aplicar()
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  const media = sistema()
  media.addEventListener('change', aplicar) // trocou o tema do sistema com a página aberta
  return () => {
    ouvintes.delete(avisar)
    media.removeEventListener('change', aplicar)
  }
}

/** Tema em uso, atualizado quando a pessoa clica no botão ou muda o tema do sistema. */
export const useTema = () => useSyncExternalStore(assinar, temaAtual)
