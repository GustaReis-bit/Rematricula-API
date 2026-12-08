// Tipos espelhando as respostas da API (backend/src/modules/*/*.entity.ts)

export type Role = 'admin' | 'aluno'
export type DiaSemana = 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO'
export type SituacaoMatricula = 'MATRICULADO' | 'APROVADO' | 'REPROVADO'

export interface AuthUser {
  id: number
  nome: string
  email: string
  role: Role
  alunoId?: number
  /** Entrou com uma senha de exemplo (pública): só pode trocar a senha. */
  trocarSenha?: boolean
}

export interface LoginResponse {
  access_token: string
  token_type: string
  expires_in: string
}

export interface Usuario {
  id: number
  nome: string
  email: string
  role: Role
  criadoEm: string
}

export interface PeriodoLetivo {
  codigo: string
  inicioRematricula: string
  fimRematricula: string
  atual: boolean
  /** Carga horária máxima por aluno no período, em horas. null = sem limite */
  cargaHorariaMaxima: number | null
  situacaoJanela: 'AGUARDANDO' | 'ABERTA' | 'ENCERRADA'
  rematriculaAberta: boolean
}

export interface PeriodoAtual {
  periodo: PeriodoLetivo | null
  rematriculaAberta: boolean
}

export interface Curso {
  id: number
  nome: string
  sigla: string
}

export interface Disciplina {
  id: number
  codigo: string
  nome: string
  cargaHoraria: number
  curso?: Curso
}

export interface PreRequisito {
  id: number
  disciplina: Disciplina
  requisito: Disciplina
}

export interface Turma {
  id: number
  disciplina: Disciplina
  professor: string
  diaSemana: DiaSemana
  horaInicio: string
  horaFim: string
  periodoLetivo: string
  vagas: number
  matriculados?: number
  vagasDisponiveis?: number
}

export interface Aluno {
  id: number
  ra: string
  usuario: Usuario
  curso: Curso
}

export interface Matricula {
  id: number
  aluno?: Aluno // presente nas listagens do admin
  turma: Turma
  situacao: SituacaoMatricula
  dataMatricula: string
  atualizadoEm: string
}

/** Lugar do aluno logado na fila de uma turma lotada. */
export interface PosicaoNaEspera {
  id: number
  turma: Turma
  criadoEm: string
  /** 1 = o próximo a ganhar a vaga */
  posicao: number
}

/** Aluno na fila de uma turma (visão do admin). */
export interface EsperaNaTurma {
  id: number
  aluno: Aluno
  criadoEm: string
  posicao: number
}
