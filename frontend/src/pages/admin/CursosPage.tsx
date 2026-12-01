import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Campo, FormularioModal } from '../../components/form'
import { Modal } from '../../components/Modal'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, BotaoConfirmar, Button, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { rest, useAcao, useCursos, useDisciplinas } from '../../hooks/useAdmin'
import { classeInput } from '../../lib/estilos'
import type { Curso } from '../../lib/types'

export function CursosPage() {
  const cursos = useCursos()
  const disciplinas = useDisciplinas()
  const [editando, setEditando] = useState<Curso | 'novo' | null>(null)
  const excluir = useAcao(rest.excluir('/cursos'), { sucesso: 'Curso excluído', invalida: ['cursos'], toastErro: true })

  const qtdDisciplinas = (cursoId: number) => (disciplinas.data ?? []).filter((d) => d.curso?.id === cursoId).length

  return (
    <div className="space-y-6">
      <Cabecalho
        titulo="Cursos"
        descricao="Cursos oferecidos pela instituição."
        acoes={
          <Button icone={Plus} onClick={() => setEditando('novo')}>
            Novo curso
          </Button>
        }
      />

      {cursos.error ? (
        <Erro mensagem={cursos.error.message} onTentarNovamente={() => cursos.refetch()} />
      ) : cursos.isPending ? (
        <Carregando />
      ) : cursos.data.length === 0 ? (
        <Card>
          <Vazio icone={GraduationCap} titulo="Nenhum curso cadastrado" />
        </Card>
      ) : (
        <Tabela colunas={['Sigla', 'Nome', 'Disciplinas', { rotulo: '', alinhar: 'direita' }]}>
          {cursos.data.map((c) => (
            <tr key={c.id}>
              <Td>
                <Badge tom="marca">{c.sigla}</Badge>
              </Td>
              <Td className="font-medium text-slate-900">{c.nome}</Td>
              <Td>
                <Link to={`/admin/disciplinas?curso=${c.id}`} className="text-brand-700 hover:underline">
                  {qtdDisciplinas(c.id)} disciplina(s)
                </Link>
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <Button variante="ghost" tamanho="sm" icone={Pencil} onClick={() => setEditando(c)}>
                    Editar
                  </Button>
                  <BotaoConfirmar
                    rotulo="Excluir"
                    icone={Trash2}
                    pergunta="Excluir?"
                    carregando={excluir.isPending && excluir.variables === c.id}
                    onConfirmar={() => excluir.mutate(c.id)}
                  />
                </div>
              </Td>
            </tr>
          ))}
        </Tabela>
      )}

      <Modal aberto={editando !== null} titulo={editando === 'novo' ? 'Novo curso' : 'Editar curso'} onFechar={() => setEditando(null)}>
        {editando !== null && <FormCurso curso={editando === 'novo' ? null : editando} onFechar={() => setEditando(null)} />}
      </Modal>
    </div>
  )
}

function FormCurso({ curso, onFechar }: { curso: Curso | null; onFechar: () => void }) {
  const [nome, setNome] = useState(curso?.nome ?? '')
  const [sigla, setSigla] = useState(curso?.sigla ?? '')
  const salvar = useAcao(
    () => {
      const dados = { nome, sigla }
      return curso ? rest.atualizar('/cursos')({ id: curso.id, dados }) : rest.criar('/cursos')(dados)
    },
    { sucesso: curso ? 'Curso atualizado' : 'Curso criado', invalida: ['cursos'] },
  )

  return (
    <FormularioModal onSubmit={() => salvar.mutate(undefined, { onSuccess: onFechar })} onCancelar={onFechar} salvando={salvar.isPending} erro={salvar.error?.message}>
      <Campo rotulo="Nome" htmlFor="nome">
        <input id="nome" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Engenharia de Software" className={classeInput} />
      </Campo>
      <Campo rotulo="Sigla" htmlFor="sigla" dica="Até 10 caracteres; é convertida para maiúsculas.">
        <input id="sigla" required maxLength={10} value={sigla} onChange={(e) => setSigla(e.target.value)} placeholder="ES" className={classeInput} />
      </Campo>
    </FormularioModal>
  )
}
