import { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { configurarApp } from '../src/config/app.config';
import { AppModule } from '../src/app.module';
import dataSource from '../src/database/data-source';

export const SENHA = 'Aluno@12345';
const DIA = 24 * 60 * 60 * 1000;

/** Data ISO a `dias` de hoje (negativo = passado). */
export const emDias = (dias: number) => new Date(Date.now() + dias * DIA).toISOString();

export async function limparBanco() {
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
  } catch {
    throw new Error('Banco de teste fora do ar. Suba com: npm run test:db');
  }
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await client.end();
}

/** Cria as tabelas como em produção: pelas migrations. */
export async function migrar() {
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}

/** API real rodando sobre um banco vazio, com atalhos para montar cenários. */
export class Ambiente {
  private constructor(
    private readonly app: INestApplication,
    public admin: string,
  ) {}

  private sequencia = 0;

  static async iniciar() {
    await limparBanco();
    await migrar();
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = modulo.createNestApplication({ logger: ['error'] });
    configurarApp(app);
    await app.listen(0, '127.0.0.1');
    const ambiente = new Ambiente(app, '');
    ambiente.admin = await ambiente.login('admin@teste.com', 'Admin@12345');
    return ambiente;
  }

  encerrar() {
    return this.app.close();
  }

  /** Acesso direto a um serviço da API, para testar o que o HTTP não consegue provocar (ex.: concorrência). */
  servico<T>(tipo: Type<T>): T {
    return this.app.get(tipo);
  }

  req(metodo: 'get' | 'post' | 'patch' | 'delete', caminho: string, token?: string, corpo?: object) {
    const r = request(this.app.getHttpServer())[metodo](caminho);
    if (token) r.set('Authorization', `Bearer ${token}`);
    return corpo ? r.send(corpo) : r;
  }

  async login(email: string, senha = SENHA): Promise<string> {
    const r = await this.req('post', '/auth/login', undefined, { email, senha }).expect(200);
    return r.body.access_token;
  }

  /** POST como admin, exigindo 201. */
  async criar(caminho: string, corpo: object) {
    const r = await this.req('post', caminho, this.admin, corpo);
    if (r.status !== 201) throw new Error(`POST ${caminho} → ${r.status}: ${JSON.stringify(r.body)}`);
    return r.body;
  }

  periodoAberto(codigo = '2026.1') {
    return this.criar('/periodos', { codigo, inicioRematricula: emDias(-1), fimRematricula: emDias(10), atual: true });
  }

  curso() {
    const n = ++this.sequencia;
    return this.criar('/cursos', { nome: `Curso ${n}`, sigla: `C${n}` });
  }

  disciplina(cursoId: number) {
    const n = ++this.sequencia;
    return this.criar('/disciplinas', { codigo: `D${n}`, nome: `Disciplina ${n}`, cargaHoraria: 60, cursoId });
  }

  turma(disciplinaId: number, dados: object = {}) {
    return this.criar('/turmas', {
      disciplinaId,
      professor: 'Prof. Teste',
      diaSemana: 'SEGUNDA',
      horaInicio: '19:00',
      horaFim: '21:00',
      periodoLetivo: '2026.1',
      vagas: 40,
      ...dados,
    });
  }

  /** Cadastra um aluno e devolve seus dados com o token de acesso. */
  async aluno(cursoId: number) {
    const n = ++this.sequencia;
    const email = `aluno${n}@teste.com`;
    const aluno = await this.criar('/alunos', { nome: `Aluno ${n}`, email, senha: SENHA, ra: `RA${n}`, cursoId });
    return { id: aluno.id as number, email, token: await this.login(email) };
  }

  matricular(token: string, turmaId: number) {
    return this.req('post', '/matriculas', token, { turmaId });
  }

  lancar(matriculaId: number, situacao: 'APROVADO' | 'REPROVADO' | 'MATRICULADO') {
    return this.req('patch', `/matriculas/${matriculaId}/situacao`, this.admin, { situacao }).expect(200);
  }
}
