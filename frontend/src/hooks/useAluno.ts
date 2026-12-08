import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '../lib/api'
import type { Aluno, Matricula, PeriodoAtual, PosicaoNaEspera, PreRequisito, Turma } from '../lib/types'

export const queryKeys = {
  aluno: ['aluno', 'me'] as const,
  turmas: (cursoId?: number) => ['turmas', cursoId] as const,
  matriculas: ['matriculas', 'me'] as const,
  prerequisitos: ['prerequisitos'] as const,
  periodoAtual: ['periodos', 'atual'] as const,
  esperas: ['lista-espera', 'me'] as const,
}

export const useAlunoLogado = () =>
  useQuery({ queryKey: queryKeys.aluno, queryFn: () => api<Aluno>('/alunos/me') })

export const useTurmasDoCurso = (cursoId?: number) =>
  useQuery({
    queryKey: queryKeys.turmas(cursoId),
    queryFn: () => api<Turma[]>(`/turmas?cursoId=${cursoId}`),
    enabled: cursoId !== undefined,
  })

export const useMinhasMatriculas = () =>
  useQuery({ queryKey: queryKeys.matriculas, queryFn: () => api<Matricula[]>('/matriculas/me') })

export const usePrerequisitos = () =>
  useQuery({ queryKey: queryKeys.prerequisitos, queryFn: () => api<PreRequisito[]>('/prerequisitos') })

export const useMinhasEsperas = () =>
  useQuery({ queryKey: queryKeys.esperas, queryFn: () => api<PosicaoNaEspera[]>('/lista-espera/me') })

export const usePeriodoAtual = () =>
  useQuery({ queryKey: queryKeys.periodoAtual, queryFn: () => api<PeriodoAtual>('/periodos/atual') })

/** Depois de matricular/cancelar, vagas e histórico mudam: recarrega os dois. */
function useRecarregarGrade() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['turmas'] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.matriculas }),
      queryClient.invalidateQueries({ queryKey: queryKeys.periodoAtual }), // a janela pode ter fechado
      queryClient.invalidateQueries({ queryKey: queryKeys.esperas }), // matricular tira o aluno das filas da disciplina
    ])
}

export function useMatricular() {
  const recarregar = useRecarregarGrade()
  return useMutation({
    mutationFn: (turma: Turma) => api<Matricula>('/matriculas', { method: 'POST', body: { turmaId: turma.id } }),
    onSuccess: (_, turma) => {
      toast.success(`Matrícula em ${turma.disciplina.codigo} realizada!`)
      return recarregar()
    },
    onError: (erro) => {
      toast.error(erro.message)
      return recarregar() // a tela pode estar desatualizada (ex.: vaga ocupada por outro aluno)
    },
  })
}

export function useCancelarMatricula() {
  const recarregar = useRecarregarGrade()
  return useMutation({
    mutationFn: (matricula: Matricula) => api<void>(`/matriculas/${matricula.id}`, { method: 'DELETE' }),
    onSuccess: (_, matricula) => {
      toast.success(`Matrícula em ${matricula.turma.disciplina.codigo} cancelada`)
      return recarregar()
    },
    onError: (erro) => toast.error(erro.message),
  })
}

export function useEntrarNaEspera() {
  const recarregar = useRecarregarGrade()
  return useMutation({
    mutationFn: (turma: Turma) => api<PosicaoNaEspera>('/lista-espera', { method: 'POST', body: { turmaId: turma.id } }),
    onSuccess: (espera, turma) => {
      toast.success(`Você entrou na lista de espera de ${turma.disciplina.codigo} (${espera.posicao}º da fila)`)
      return recarregar()
    },
    onError: (erro) => {
      toast.error(erro.message)
      return recarregar() // ex.: abriu uma vaga enquanto a tela estava aberta
    },
  })
}

export function useSairDaEspera() {
  const recarregar = useRecarregarGrade()
  return useMutation({
    mutationFn: (turma: Turma) => api<void>(`/lista-espera/${turma.id}`, { method: 'DELETE' }),
    onSuccess: (_, turma) => {
      toast.success(`Você saiu da lista de espera de ${turma.disciplina.codigo}`)
      return recarregar()
    },
    onError: (erro) => toast.error(erro.message),
  })
}
