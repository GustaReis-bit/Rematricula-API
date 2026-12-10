import { AlertTriangle, Loader2, type LucideIcon } from 'lucide-react'
import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../lib/cx'


type Variante = 'primary' | 'secondary' | 'danger' | 'ghost'

const VARIANTES: Record<Variante, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 focus-visible:outline-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400',
  secondary: 'bg-superficie text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600 dark:hover:bg-red-500',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  carregando?: boolean
  icone?: LucideIcon
  tamanho?: 'sm' | 'md'
}

export function Button({
  variante = 'primary',
  carregando = false,
  icone: Icone,
  tamanho = 'md',
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      // Botão só com ícone: o title (dica ao passar o mouse) também vira o nome lido pelo leitor de tela
      aria-label={children === undefined || children === '' ? props.title : undefined}
      {...props}
      disabled={disabled || carregando}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        tamanho === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-sm',
        VARIANTES[variante],
        className,
      )}
    >
      {carregando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icone && <Icone className="size-4" aria-hidden />}
      {children}
    </button>
  )
}

type Tom = 'neutro' | 'sucesso' | 'aviso' | 'perigo' | 'info' | 'marca'

const TONS: Record<Tom, string> = {
  neutro: 'bg-slate-100 text-slate-700 ring-slate-200',
  sucesso: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  aviso: 'bg-amber-50 text-amber-800 ring-amber-200',
  perigo: 'bg-red-50 text-red-700 ring-red-200',
  info: 'bg-sky-50 text-sky-700 ring-sky-200',
  marca: 'bg-brand-50 text-brand-700 ring-brand-200',
}

export function Badge({ tom = 'neutro', children }: { tom?: Tom; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', TONS[tom])}>
      {children}
    </span>
  )
}

export function Card({ className, children, role }: { className?: string; children: ReactNode; role?: 'alert' | 'region' }) {
  return (
    <div role={role} className={cx('rounded-xl bg-superficie shadow-sm ring-1 ring-slate-200', className)}>
      {children}
    </div>
  )
}

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {texto}
    </div>
  )
}

export function Vazio({ icone: Icone, titulo, children }: { icone: LucideIcon; titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="rounded-full bg-slate-100 p-3">
        <Icone className="size-6 text-slate-400" aria-hidden />
      </div>
      <p className="font-medium text-slate-700">{titulo}</p>
      {children && <p className="max-w-sm text-sm text-slate-500">{children}</p>}
    </div>
  )
}

export function Erro({ mensagem, onTentarNovamente }: { mensagem: string; onTentarNovamente?: () => void }) {
  return (
    <Card role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <AlertTriangle className="size-6 text-amber-500" aria-hidden />
      <p className="text-sm text-slate-600">{mensagem}</p>
      {onTentarNovamente && (
        <Button variante="secondary" tamanho="sm" onClick={onTentarNovamente}>
          Tentar novamente
        </Button>
      )}
    </Card>
  )
}

/** Botão que pede confirmação inline (sem window.confirm). */
export function BotaoConfirmar({
  rotulo,
  pergunta,
  onConfirmar,
  carregando,
  icone,
}: {
  rotulo: string
  pergunta: string
  onConfirmar: () => void
  carregando?: boolean
  icone?: LucideIcon
}) {
  const [confirmando, setConfirmando] = useState(false)

  if (!confirmando) {
    return (
      <Button
        variante="secondary"
        tamanho="sm"
        icone={icone}
        onClick={() => setConfirmando(true)}
        carregando={carregando}
        // Só com ícone (ex.: lixeira), a pergunta serve de nome e de dica
        title={rotulo ? undefined : pergunta}
      >
        {rotulo}
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-600">{pergunta}</span>
      <Button variante="danger" tamanho="sm" carregando={carregando} onClick={() => { onConfirmar(); setConfirmando(false) }}>
        Sim
      </Button>
      <Button variante="ghost" tamanho="sm" onClick={() => setConfirmando(false)}>
        Não
      </Button>
    </div>
  )
}

