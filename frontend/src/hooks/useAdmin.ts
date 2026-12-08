import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '../lib/api'
import type { Area, RegistroDeAuditoria } from '../lib/auditoria'
import type { Pagina } from '../lib/paginacao'
import type {
  Aluno,
  Curso,
  Disciplina,
  EsperaNaTurma,
  Matricula,
  PeriodoLetivo,
  PreRequisito,
  SituacaoMatricula,
  Turma,
  Usuario,
} from '../lib/types'

/** Monta "/caminho?a=1&b=2" ignorando filtros vazios. */
function comFiltros(caminho: string, filtros: Record<string, string | number | undefined> = {}) {
  const q = new URLSearchParams()
  for (const [chave, valor] of Object.entries(filtros)) if (valor !== undefined && valor !== '') q.set(chave, String(valor))
  const qs = q.toString()
  return qs ? `${caminho}?${qs}` : caminho
}

// ---------- Consultas ----------
// As chaves começam pelo nome do recurso: invalidar ['turmas'] atualiza todas as listas de turmas
// (inclusive as do portal do aluno).

export const usePeriodos = () => useQuery({ queryKey: ['periodos', 'lista'], queryFn: () => api<PeriodoLetivo[]>('/periodos') })

export const useCursos = () => useQuery({ queryKey: ['cursos'], queryFn: () => api<Curso[]>('/cursos') })

export const useDisciplinas = (filtros: { cursoId?: number } = {}) =>
  useQuery({ queryKey: ['disciplinas', filtros], queryFn: () => api<Disciplina[]>(comFiltros('/disciplinas', filtros)) })

export const usePrerequisitosAdmin = () =>
  useQuery({ queryKey: ['prerequisitos'], queryFn: () => api<PreRequisito[]>('/prerequisitos') })

export const useTurmas = (filtros: { periodoLetivo?: string; cursoId?: number; disciplinaId?: number } = {}) =>
  useQuery({ queryKey: ['turmas', 'admin', filtros], queryFn: () => api<Turma[]>(comFiltros('/turmas', filtros)) })

/** Fila de espera da turma, na ordem em que as vagas serão oferecidas. */
export const useFilaDaTurma = (turmaId: number) =>
  useQuery({ queryKey: ['lista-espera', 'turma', turmaId], queryFn: () => api<EsperaNaTurma[]>(`/lista-espera/turma/${turmaId}`) })

export const useTurma = (id: number) => useQuery({ queryKey: ['turmas', 'detalhe', id], queryFn: () => api<Turma>(`/turmas/${id}`) })

/** Lista paginada; enquanto a próxima página carrega, a anterior continua na tela. */
export const useAlunos = (filtros: { cursoId?: number; busca?: string; pagina?: number; porPagina?: number } = {}) =>
  useQuery({
    queryKey: ['alunos', filtros],
    queryFn: () => api<Pagina<Aluno>>(comFiltros('/alunos', filtros)),
    placeholderData: keepPreviousData,
  })

export const useAluno = (id: number) => useQuery({ queryKey: ['alunos', 'detalhe', id], queryFn: () => api<Aluno>(`/alunos/${id}`) })

export const useMatriculas = (
  filtros: { turmaId?: number; alunoId?: number; situacao?: SituacaoMatricula; periodoLetivo?: string } = {},
  habilitado = true,
) =>
  useQuery({
    queryKey: ['matriculas', 'admin', filtros],
    queryFn: () => api<Matricula[]>(comFiltros('/matriculas', filtros)),
    enabled: habilitado,
  })

/** Registro de atividades, do mais recente para o mais antigo. */
export const useAuditoria = (filtros: { busca?: string; area?: Area | ''; pagina?: number } = {}) =>
  useQuery({
    queryKey: ['auditoria', filtros],
    queryFn: () => api<Pagina<RegistroDeAuditoria>>(comFiltros('/auditoria', filtros)),
    placeholderData: keepPreviousData,
  })

export const useAdmins = () => useQuery({ queryKey: ['admins'], queryFn: () => api<Usuario[]>('/admins') })

// ---------- Ações ----------

/**
 * Mutação padrão do painel: chama a API, mostra o toast de sucesso e recarrega as listas afetadas.
 * Erros de formulário aparecem dentro do modal (use `erro.message`); nos demais casos, `toastErro: true`.
 */
export function useAcao<V, R = unknown>(
  executar: (vars: V) => Promise<R>,
  opcoes: { sucesso?: string | ((vars: V) => string); invalida: string[]; toastErro?: boolean },
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: executar,
    onSuccess: async (_, vars) => {
      if (opcoes.sucesso) toast.success(typeof opcoes.sucesso === 'function' ? opcoes.sucesso(vars) : opcoes.sucesso)
      await Promise.all(opcoes.invalida.map((chave) => queryClient.invalidateQueries({ queryKey: [chave] })))
    },
    onError: (erro) => {
      if (opcoes.toastErro) toast.error(erro.message)
    },
  })
}

/** Atalhos REST. */
export const rest = {
  criar: <T>(caminho: string) => (dados: unknown) => api<T>(caminho, { method: 'POST', body: dados }),
  atualizar:
    <T>(caminho: string) =>
    ({ id, dados }: { id: number | string; dados: unknown }) =>
      api<T>(`${caminho}/${id}`, { method: 'PATCH', body: dados }),
  excluir: (caminho: string) => (id: number | string) => api<void>(`${caminho}/${id}`, { method: 'DELETE' }),
}
