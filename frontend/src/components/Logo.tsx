import { GraduationCap } from 'lucide-react'

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={claro ? 'rounded-lg bg-white/15 p-1.5' : 'rounded-lg bg-brand-800 p-1.5'}>
        <GraduationCap className="size-5 text-white" />
      </div>
      <span className={claro ? 'text-lg font-semibold text-white' : 'text-lg font-semibold text-brand-900 dark:text-white'}>
        Rematrícula
      </span>
    </div>
  )
}
