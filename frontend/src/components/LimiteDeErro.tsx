import { AlertTriangle, RotateCw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Logo } from './Logo'
import { Button } from './ui'

/**
 * Se um componente quebrar, mostra uma tela com a opção de recarregar em vez de deixar a página em branco.
 * Precisa ser uma classe: o React só oferece "error boundary" assim.
 */
export class LimiteDeErro extends Component<{ children: ReactNode }, { erro: Error | null }> {
  state = { erro: null as Error | null }

  static getDerivedStateFromError(erro: Error) {
    return { erro }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error('Erro na tela:', erro, info.componentStack)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <Logo />
        <div className="rounded-full bg-amber-50 p-4">
          <AlertTriangle className="size-8 text-amber-500" aria-hidden />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-slate-900">Algo deu errado</h1>
          <p className="max-w-sm text-sm text-slate-500">
            Recarregue a página. Se o problema continuar, avise a secretaria.
          </p>
        </div>
        <Button icone={RotateCw} onClick={() => window.location.reload()}>
          Recarregar
        </Button>
      </main>
    )
  }
}
