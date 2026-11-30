import { ExternalLink, LogOut, Wrench } from 'lucide-react'
import { Logo } from '../../components/Logo'
import { Button, Card } from '../../components/ui'
import { useAuth } from '../../lib/auth-context'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'

/** Provisório: o painel do admin é a próxima etapa do front-end. */
export function AdminPage() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-6">
      <Logo />
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 w-fit rounded-full bg-brand-50 p-3">
          <Wrench className="size-6 text-brand-600" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">Olá, {user?.nome}</h1>
        <p className="mt-2 text-sm text-slate-500">
          O painel do administrador está em construção. Enquanto isso, os cadastros podem ser feitos pelo Swagger.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
            <Button icone={ExternalLink}>Abrir Swagger</Button>
          </a>
          <Button variante="secondary" icone={LogOut} onClick={logout}>
            Sair
          </Button>
        </div>
      </Card>
    </div>
  )
}
