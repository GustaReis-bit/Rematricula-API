import { ArrowLeft, History, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { useAluno, useMatriculas } from '../../hooks/useAdmin'
import { horario, ordenarPeriodos, SITUACAO_LABEL } from '../../lib/format'
import { FormAluno } from './AlunosPage'

const TOM = { MATRICULADO: 'info', APROVADO: 'sucesso', REPROVADO: 'perigo' } as const

export function AlunoDetalhePage() {
  const id = Number(useParams().id)
  const aluno = useAluno(id)
  const matriculas = useMatriculas({ alunoId: id })
  const [editando, setEditando] = useState(false)

  if (aluno.error) return <Erro mensagem={aluno.error.message} />
  if (aluno.isPending) return <Carregando />
  const a = aluno.data
  const todas = matriculas.data ?? []
  const aprovadas = todas.filter((m) => m.situacao === 'APROVADO')
  const carga = aprovadas.reduce((s, m) => s + m.turma.disciplina.cargaHoraria, 0)

  return (
    <div className="space-y-6">
      <Link to="/admin/alunos" className="flex w-fit items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Alunos
      </Link>

      <Cabecalho
        titulo={a.usuario.nome}
        descricao={`RA ${a.ra} · ${a.curso.nome} · ${a.usuario.email}`}
        acoes={
          <Button variante="secondary" icone={Pencil} onClick={() => setEditando(true)}>
            Editar
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Aprovações', aprovadas.length],
          ['Carga horária concluída', `${carga}h`],
          ['Cursando', todas.filter((m) => m.situacao === 'MATRICULADO').length],
        ].map(([rotulo, valor]) => (
          <Card key={rotulo} className="p-4">
            <p className="text-xl font-semibold text-slate-900">{valor}</p>
            <p className="text-xs text-slate-500">{rotulo}</p>
          </Card>
        ))}
      </div>

      {matriculas.isPending ? (
        <Carregando texto="Carregando histórico..." />
      ) : todas.length === 0 ? (
        <Card>
          <Vazio icone={History} titulo="Nenhuma matrícula ainda" />
        </Card>
      ) : (
        ordenarPeriodos(todas.map((m) => m.turma.periodoLetivo)).map((periodo) => (
          <div key={periodo} className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{periodo}</h2>
            <Tabela colunas={['Disciplina', 'Turma', 'Carga', 'Situação']}>
              {todas
                .filter((m) => m.turma.periodoLetivo === periodo)
                .map((m) => (
                  <tr key={m.id}>
                    <Td>
                      <Link to={`/admin/turmas/${m.turma.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {m.turma.disciplina.codigo} · {m.turma.disciplina.nome}
                      </Link>
                    </Td>
                    <Td className="text-slate-600">
                      {m.turma.professor} · {horario(m.turma)}
                    </Td>
                    <Td className="text-slate-600">{m.turma.disciplina.cargaHoraria}h</Td>
                    <Td>
                      <Badge tom={TOM[m.situacao]}>{SITUACAO_LABEL[m.situacao]}</Badge>
                    </Td>
                  </tr>
                ))}
            </Tabela>
          </div>
        ))
      )}

      <Modal aberto={editando} titulo="Editar aluno" onFechar={() => setEditando(false)}>
        {editando && <FormAluno aluno={a} onFechar={() => setEditando(false)} />}
      </Modal>
    </div>
  )
}
