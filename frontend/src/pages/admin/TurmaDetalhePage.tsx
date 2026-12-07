import { ArrowLeft, Check, ClipboardList, Download, RotateCcw, X } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { api } from '../../lib/api'
import { useAcao, useMatriculas, useTurma } from '../../hooks/useAdmin'
import { baixarCsv, csvDeMatriculas, paraNomeDeArquivo } from '../../lib/csv'
import { data, horario, SITUACAO_LABEL } from '../../lib/format'
import type { Matricula, SituacaoMatricula } from '../../lib/types'
import { Ocupacao } from './TurmasPage'

const TOM = { MATRICULADO: 'info', APROVADO: 'sucesso', REPROVADO: 'perigo' } as const

const lancar = ({ id, situacao }: { id: number; situacao: SituacaoMatricula }) =>
  api<Matricula>(`/matriculas/${id}/situacao`, { method: 'PATCH', body: { situacao } })

/** Diário da turma: alunos matriculados e lançamento de resultados. */
export function TurmaDetalhePage() {
  const id = Number(useParams().id)
  const turma = useTurma(id)
  const matriculas = useMatriculas({ turmaId: id })

  const atualizar = useAcao(lancar, {
    sucesso: ({ situacao }) => `Situação alterada para ${SITUACAO_LABEL[situacao].toLowerCase()}`,
    invalida: ['matriculas'],
    toastErro: true,
  })
  const emCurso = (matriculas.data ?? []).filter((m) => m.situacao === 'MATRICULADO')
  const aprovarTodos = useAcao(() => Promise.all(emCurso.map((m) => lancar({ id: m.id, situacao: 'APROVADO' }))), {
    sucesso: `${emCurso.length} aluno(s) aprovado(s)`,
    invalida: ['matriculas'],
    toastErro: true,
  })
  const cancelar = useAcao((mid: number) => api<void>(`/matriculas/${mid}`, { method: 'DELETE' }), {
    sucesso: 'Matrícula cancelada',
    invalida: ['matriculas', 'turmas'],
    toastErro: true,
  })

  if (turma.error) return <Erro mensagem={turma.error.message} />
  if (turma.isPending) return <Carregando />
  const t = turma.data

  return (
    <div className="space-y-6">
      <Link to="/admin/turmas" className="flex w-fit items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Turmas
      </Link>

      <Cabecalho
        titulo={`${t.disciplina.codigo} · ${t.disciplina.nome}`}
        descricao={`${t.professor} · ${horario(t)} · ${t.periodoLetivo}`}
        acoes={
          <>
            {(matriculas.data?.length ?? 0) > 0 && (
              <Button
                variante="secondary"
                icone={Download}
                onClick={() =>
                  baixarCsv(`turma-${paraNomeDeArquivo(`${t.disciplina.codigo} ${t.periodoLetivo}`)}-${t.id}.csv`, csvDeMatriculas(matriculas.data ?? []))
                }
              >
                Exportar CSV
              </Button>
            )}
            {emCurso.length > 0 && (
              <BotaoConfirmar
                rotulo={`Aprovar todos em curso (${emCurso.length})`}
                icone={Check}
                pergunta={`Aprovar ${emCurso.length} aluno(s)?`}
                carregando={aprovarTodos.isPending}
                onConfirmar={() => aprovarTodos.mutate(undefined)}
              />
            )}
          </>
        }
      />

      <Card className="flex flex-wrap items-center gap-6 p-4">
        <Ocupacao turma={t} />
        <div className="flex gap-2 text-sm">
          {(['MATRICULADO', 'APROVADO', 'REPROVADO'] as const).map((s) => (
            <Badge key={s} tom={TOM[s]}>
              {SITUACAO_LABEL[s]}: {(matriculas.data ?? []).filter((m) => m.situacao === s).length}
            </Badge>
          ))}
        </div>
      </Card>

      {matriculas.error ? (
        <Erro mensagem={matriculas.error.message} onTentarNovamente={() => matriculas.refetch()} />
      ) : matriculas.isPending ? (
        <Carregando />
      ) : matriculas.data.length === 0 ? (
        <Card>
          <Vazio icone={ClipboardList} titulo="Nenhum aluno matriculado nesta turma" />
        </Card>
      ) : (
        <Tabela colunas={['Aluno', 'RA', 'Matrícula', 'Situação', { rotulo: 'Lançar resultado', alinhar: 'direita' }]}>
          {matriculas.data.map((m) => {
            const ocupado = atualizar.isPending && atualizar.variables?.id === m.id
            return (
              <tr key={m.id}>
                <Td>
                  <Link to={`/admin/alunos/${m.aluno?.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {m.aluno?.usuario.nome}
                  </Link>
                  <p className="text-xs text-slate-500">{m.aluno?.usuario.email}</p>
                </Td>
                <Td className="text-slate-600">{m.aluno?.ra}</Td>
                <Td className="text-slate-600">{data(m.dataMatricula)}</Td>
                <Td>
                  <Badge tom={TOM[m.situacao]}>{SITUACAO_LABEL[m.situacao]}</Badge>
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {m.situacao === 'MATRICULADO' ? (
                      <>
                        <Button tamanho="sm" icone={Check} carregando={ocupado && atualizar.variables?.situacao === 'APROVADO'} onClick={() => atualizar.mutate({ id: m.id, situacao: 'APROVADO' })}>
                          Aprovar
                        </Button>
                        <Button variante="secondary" tamanho="sm" icone={X} carregando={ocupado && atualizar.variables?.situacao === 'REPROVADO'} onClick={() => atualizar.mutate({ id: m.id, situacao: 'REPROVADO' })}>
                          Reprovar
                        </Button>
                        <BotaoConfirmar rotulo="Cancelar" pergunta="Cancelar matrícula?" carregando={cancelar.isPending && cancelar.variables === m.id} onConfirmar={() => cancelar.mutate(m.id)} />
                      </>
                    ) : (
                      <Button variante="ghost" tamanho="sm" icone={RotateCcw} carregando={ocupado} onClick={() => atualizar.mutate({ id: m.id, situacao: 'MATRICULADO' })}>
                        Desfazer
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            )
          })}
        </Tabela>
      )}
    </div>
  )
}
