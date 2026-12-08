import { EmailService } from '../src/modules/email/email.service';
import { Ambiente, emDias } from './ambiente';

describe('Lista de espera', () => {
  let amb: Ambiente;
  let cursoId: number;
  let enviar: jest.SpyInstance;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    await amb.periodoAberto();
    cursoId = (await amb.curso()).id;
    enviar = jest.spyOn(amb.servico(EmailService), 'enviar');
  });
  beforeEach(() => enviar.mockReset().mockResolvedValue(true));
  afterAll(() => amb?.encerrar());

  const novaTurma = async (dados: object = {}) => amb.turma((await amb.disciplina(cursoId)).id, dados);
  const entrar = (token: string, turmaId: number) => amb.req('post', '/lista-espera', token, { turmaId });
  const minhas = async (token: string) => (await amb.req('get', '/lista-espera/me', token).expect(200)).body;
  const aguardarEnvios = () => new Promise((r) => setTimeout(r, 150));

  /** Turma de 1 vaga já ocupada; devolve a turma e a matrícula de quem a ocupa. */
  async function turmaLotada(dados: object = {}) {
    const turma = await novaTurma({ vagas: 1, ...dados });
    const dono = await amb.aluno(cursoId);
    const { body: matricula } = await amb.matricular(dono.token, turma.id).expect(201);
    return { turma, dono, matriculaId: matricula.id as number };
  }

  it('só entra na fila de turma lotada, uma vez, e vê a posição', async () => {
    const livre = await novaTurma({ vagas: 5 });
    const { turma } = await turmaLotada();
    const [a, b] = [await amb.aluno(cursoId), await amb.aluno(cursoId)];

    const r = await entrar(a.token, livre.id).expect(409);
    expect(r.body.message).toMatch(/ainda tem vagas/);

    expect((await entrar(a.token, turma.id).expect(201)).body.posicao).toBe(1);
    expect((await entrar(b.token, turma.id).expect(201)).body.posicao).toBe(2);
    await entrar(a.token, turma.id).expect(409);
    expect(await minhas(b.token)).toMatchObject([{ turma: { id: turma.id }, posicao: 2 }]);

    const fila = (await amb.req('get', `/lista-espera/turma/${turma.id}`, amb.admin).expect(200)).body;
    expect(fila.map((e: { aluno: { id: number } }) => e.aluno.id)).toEqual([a.id, b.id]);
    await amb.req('get', `/lista-espera/turma/${turma.id}`, a.token).expect(403);
  });

  it('cancelar a matrícula passa a vaga ao primeiro da fila, que recebe um e-mail', async () => {
    const { turma, dono, matriculaId } = await turmaLotada();
    const [a, b] = [await amb.aluno(cursoId), await amb.aluno(cursoId)];
    await entrar(a.token, turma.id).expect(201);
    await entrar(b.token, turma.id).expect(201);

    await amb.req('delete', `/matriculas/${matriculaId}`, dono.token).expect(204);

    const daA = (await amb.req('get', '/matriculas/me', a.token).expect(200)).body;
    expect(daA).toMatchObject([{ turma: { id: turma.id }, situacao: 'MATRICULADO' }]);
    expect(await minhas(a.token)).toEqual([]);
    expect(await minhas(b.token)).toMatchObject([{ posicao: 1 }]);

    await aguardarEnvios();
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0]).toMatchObject({ para: a.email, assunto: expect.stringMatching(/^Vaga liberada/) });
  });

  it('pula quem não pode mais cursar (ex.: choque de horário), que continua na fila', async () => {
    const { turma, dono, matriculaId } = await turmaLotada();
    const [a, b] = [await amb.aluno(cursoId), await amb.aluno(cursoId)];
    await entrar(a.token, turma.id).expect(201);
    await entrar(b.token, turma.id).expect(201);
    // Depois de entrar na fila, "a" se matricula em outra turma no mesmo horário
    await amb.matricular(a.token, (await novaTurma()).id).expect(201);

    await amb.req('delete', `/matriculas/${matriculaId}`, dono.token).expect(204);

    expect((await amb.req('get', '/matriculas/me', b.token).expect(200)).body).toMatchObject([{ turma: { id: turma.id } }]);
    expect(await minhas(a.token)).toMatchObject([{ turma: { id: turma.id }, posicao: 1 }]);
  });

  it('aumentar as vagas da turma matricula a fila na ordem', async () => {
    const { turma } = await turmaLotada();
    const alunos = [await amb.aluno(cursoId), await amb.aluno(cursoId), await amb.aluno(cursoId)];
    for (const a of alunos) await entrar(a.token, turma.id).expect(201);

    const r = await amb.req('patch', `/turmas/${turma.id}`, amb.admin, { vagas: 3 }).expect(200);
    expect(r.body.vagasDisponiveis).toBe(0);
    const fila = (await amb.req('get', `/lista-espera/turma/${turma.id}`, amb.admin).expect(200)).body;
    expect(fila.map((e: { aluno: { id: number } }) => e.aluno.id)).toEqual([alunos[2].id]);
  });

  it('matricular-se em outra turma da disciplina tira o aluno da fila dela', async () => {
    const disciplinaId = (await amb.disciplina(cursoId)).id;
    const lotada = await amb.turma(disciplinaId, { vagas: 1 });
    await amb.matricular((await amb.aluno(cursoId)).token, lotada.id).expect(201);
    const outra = await amb.turma(disciplinaId, { diaSemana: 'TERCA' });
    const a = await amb.aluno(cursoId);

    await entrar(a.token, lotada.id).expect(201);
    await amb.matricular(a.token, outra.id).expect(201);
    expect(await minhas(a.token)).toEqual([]);
  });

  it('exige as outras regras da matrícula (ex.: pré-requisito) e deixa sair da fila', async () => {
    const requisito = await amb.disciplina(cursoId);
    const { turma } = await turmaLotada();
    await amb.criar('/prerequisitos', { disciplinaId: turma.disciplina.id, requisitoId: requisito.id });
    const a = await amb.aluno(cursoId);
    const r = await entrar(a.token, turma.id).expect(400);
    expect(r.body.message).toMatch(/Pré-requisitos/);

    const { turma: outra } = await turmaLotada();
    await entrar(a.token, outra.id).expect(201);
    await amb.req('delete', `/lista-espera/${outra.id}`, a.token).expect(204);
    await amb.req('delete', `/lista-espera/${outra.id}`, a.token).expect(404);
  });

  it('com a rematrícula fechada, não entra na fila e a vaga não é passada adiante', async () => {
    const { turma, matriculaId } = await turmaLotada();
    const a = await amb.aluno(cursoId);
    await entrar(a.token, turma.id).expect(201);

    await amb.req('patch', '/periodos/2026.1', amb.admin, { inicioRematricula: emDias(-5), fimRematricula: emDias(-1) }).expect(200);
    try {
      await entrar((await amb.aluno(cursoId)).token, turma.id).expect(400);
      // O admin cancela fora da janela: a fila continua esperando a próxima rematrícula
      await amb.req('delete', `/matriculas/${matriculaId}`, amb.admin).expect(204);
      expect((await amb.req('get', '/matriculas/me', a.token).expect(200)).body).toEqual([]);
      expect(await minhas(a.token)).toMatchObject([{ posicao: 1 }]);
    } finally {
      await amb.req('patch', '/periodos/2026.1', amb.admin, { inicioRematricula: emDias(-1), fimRematricula: emDias(10) }).expect(200);
    }
  });
});
