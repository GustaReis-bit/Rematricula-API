import { Clock, Hourglass, Plus, User, X } from 'lucide-react'
import { Badge, BotaoConfirmar, Button, Card } from '../../components/ui'
import { cx } from '../../lib/cx'
import type { StatusTurma } from '../../lib/elegibilidade'
import { DIA_CURTO, horario } from '../../lib/format'
import type { Turma } from '../../lib/types'

interface Props {
  turma: Turma
  status: StatusTurma
  onMatricular: () => void
  onCancelar: () => void
  onEntrarNaEspera: () => void
  onSairDaEspera: () => void
  matriculando: boolean
  cancelando: boolean
  mexendoNaFila: boolean
}

export function TurmaCard({ turma, status, ...acoes }: Props) {
  const inativa = !['disponivel', 'matriculado', 'na-espera'].includes(status.tipo)

  return (
    <Card
      className={cx(
        'flex flex-col gap-4 p-5 transition sm:flex-row sm:items-center',
        status.tipo === 'matriculado' && 'ring-2 ring-emerald-300',
        status.tipo === 'na-espera' && 'ring-2 ring-sky-300',
        inativa && 'bg-slate-50/60',
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tom="marca">{turma.disciplina.codigo}</Badge>
          <h3 className={cx('font-semibold', inativa ? 'text-slate-500' : 'text-slate-900')}>{turma.disciplina.nome}</h3>
          <span className="text-xs text-slate-500">{turma.disciplina.cargaHoraria}h</span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <User className="size-4 text-slate-400" />
            {turma.professor}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-4 text-slate-400" />
            {horario(turma)}
          </span>
        </div>
        <Motivo status={status} />
      </div>

      <div className="flex items-center gap-5 sm:flex-col sm:items-end sm:gap-3">
        <Vagas turma={turma} />
        <Acao status={status} {...acoes} />
      </div>
    </Card>
  )
}

function Vagas({ turma }: { turma: Turma }) {
  const livres = turma.vagasDisponiveis ?? 0
  const pct = turma.vagas > 0 ? ((turma.vagas - livres) / turma.vagas) * 100 : 100
  const cor = livres === 0 ? 'bg-red-500' : livres / turma.vagas < 0.3 ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className="w-32 text-right">
      <p className="text-xs text-slate-500">
        <span className="font-semibold text-slate-800">{livres}</span> de {turma.vagas} vagas
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className={cx('h-full rounded-full', cor)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Motivo({ status }: { status: StatusTurma }) {
  switch (status.tipo) {
    case 'prerequisito':
      return (
        <p className="text-sm text-amber-700">
          Requer aprovação em: {status.pendentes.map((d) => `${d.codigo} (${d.nome})`).join(', ')}
        </p>
      )
    case 'choque':
      return (
        <p className="text-sm text-amber-700">
          Conflita com {status.com.disciplina.codigo} ({DIA_CURTO[status.com.diaSemana]} {status.com.horaInicio}–
          {status.com.horaFim})
        </p>
      )
    case 'limite':
      return (
        <p className="text-sm text-amber-700">
          Passaria do limite de {status.maximo}h do período: você já tem {status.cursando}h
        </p>
      )
    case 'na-espera':
      return (
        <p className="text-sm text-sky-700">
          Você é o {status.posicao}º da fila. Se abrir uma vaga, a matrícula é feita sozinha e você recebe um e-mail.
        </p>
      )
    case 'cursando-outra':
      return (
        <p className="text-sm text-sky-700">
          Você já está na turma de {status.turma.professor} ({horario(status.turma)})
        </p>
      )
    default:
      return null
  }
}

function Acao({
  status,
  onMatricular,
  onCancelar,
  onEntrarNaEspera,
  onSairDaEspera,
  matriculando,
  cancelando,
  mexendoNaFila,
}: Omit<Props, 'turma'>) {
  switch (status.tipo) {
    case 'disponivel':
      return (
        <Button tamanho="sm" icone={Plus} carregando={matriculando} onClick={onMatricular}>
          Matricular
        </Button>
      )
    case 'matriculado':
      return (
        <div className="flex flex-col items-end gap-2">
          <Badge tom="sucesso">Matriculado</Badge>
          {status.podeCancelar && (
          <BotaoConfirmar
            rotulo="Cancelar"
            icone={X}
            pergunta="Cancelar matrícula?"
            onConfirmar={onCancelar}
            carregando={cancelando}
          />
          )}
        </div>
      )
    case 'aprovado':
      return <Badge tom="sucesso">Já aprovado</Badge>
    case 'cursando-outra':
      return <Badge tom="info">Em outra turma</Badge>
    case 'ja-cursou':
      return <Badge>Já cursou esta turma</Badge>
    case 'prerequisito':
      return <Badge tom="aviso">Pré-requisito pendente</Badge>
    case 'sem-vagas':
      return (
        <div className="flex flex-col items-end gap-2">
          <Badge tom="perigo">Sem vagas</Badge>
          {status.podeEsperar && (
            <Button variante="secondary" tamanho="sm" icone={Hourglass} carregando={mexendoNaFila} onClick={onEntrarNaEspera}>
              Entrar na lista de espera
            </Button>
          )}
        </div>
      )
    case 'na-espera':
      return (
        <div className="flex flex-col items-end gap-2">
          <Badge tom="info">Na lista de espera · {status.posicao}º</Badge>
          <BotaoConfirmar
            rotulo="Sair da fila"
            icone={X}
            pergunta="Sair da lista de espera?"
            onConfirmar={onSairDaEspera}
            carregando={mexendoNaFila}
          />
        </div>
      )
    case 'choque':
      return <Badge tom="aviso">Choque de horário</Badge>
    case 'limite':
      return <Badge tom="aviso">Limite de carga horária</Badge>
    case 'fechado':
      return <Badge>Fora da rematrícula</Badge>
  }
}
