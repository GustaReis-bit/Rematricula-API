import { Ambiente, SENHA } from './ambiente';

type Registro = {
  usuarioEmail: string;
  perfil: string;
  metodo: string;
  rota: string;
  caminho: string;
  status: number;
  detalhes: { parametros?: Record<string, string>; dados?: Record<string, unknown>; resultado?: Record<string, unknown> };
};

describe('Auditoria', () => {
  let amb: Ambiente;
  let cursoId: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    await amb.periodoAberto();
    cursoId = (await amb.curso()).id;
  });
  afterAll(() => amb?.encerrar());

  const listar = async (filtros = '') => {
    const { body } = await amb.req('get', `/auditoria?porPagina=100${filtros}`, amb.admin).expect(200);
    return body as { itens: Registro[]; total: number };
  };
  const ultimo = async () => (await listar()).itens[0];

  it('registra quem fez, a rota e um resumo do que foi criado', async () => {
    const curso = await amb.criar('/cursos', { nome: 'Engenharia de Software', sigla: 'ESW' });
    expect(await ultimo()).toMatchObject({
      usuarioEmail: 'admin@teste.com',
      perfil: 'admin',
      metodo: 'POST',
      rota: '/cursos',
      caminho: '/cursos',
      status: 201,
      detalhes: { dados: { nome: 'Engenharia de Software', sigla: 'ESW' }, resultado: { id: curso.id, sigla: 'ESW' } },
    });
  });

  it('guarda a rota com os parâmetros no lugar dos valores', async () => {
    const turma = await amb.turma((await amb.disciplina(cursoId)).id);
    const { token } = await amb.aluno(cursoId);
    const { body: matricula } = await amb.matricular(token, turma.id).expect(201);
    await amb.lancar(matricula.id, 'APROVADO');

    expect(await ultimo()).toMatchObject({
      metodo: 'PATCH',
      rota: '/matriculas/:id/situacao',
      caminho: `/matriculas/${matricula.id}/situacao`,
      detalhes: { parametros: { id: String(matricula.id) }, dados: { situacao: 'APROVADO' }, resultado: { situacao: 'APROVADO' } },
    });
  });

  it('a ação do aluno também fica registrada, com o perfil dele', async () => {
    const turma = await amb.turma((await amb.disciplina(cursoId)).id);
    const aluno = await amb.aluno(cursoId);
    await amb.matricular(aluno.token, turma.id).expect(201);
    expect(await ultimo()).toMatchObject({ usuarioEmail: aluno.email, perfil: 'aluno', rota: '/matriculas' });
  });

  it('senhas nunca são guardadas', async () => {
    await amb.criar('/alunos', { nome: 'Bia', email: 'bia@teste.com', senha: SENHA, ra: 'BIA', cursoId });
    const { token } = await amb.aluno(cursoId);
    await amb.req('patch', '/auth/senha', token, { senhaAtual: SENHA, novaSenha: 'NovaSenha@123' }).expect(200);

    const { itens } = await listar();
    expect(itens[0]).toMatchObject({ rota: '/auth/senha', detalhes: {} });
    expect(itens.find((r) => r.detalhes.dados?.nome === 'Bia')?.detalhes.dados).toEqual({
      nome: 'Bia',
      email: 'bia@teste.com',
      ra: 'BIA',
      cursoId,
    });
    expect(JSON.stringify(itens.map((r) => r.detalhes))).not.toMatch(/senha|Aluno@12345|NovaSenha|access_token/i);
  });

  it('consultas, login e pedidos recusados não são registrados', async () => {
    const antes = (await listar()).total;
    await amb.req('get', '/cursos', amb.admin).expect(200);
    await amb.login('admin@teste.com', 'Admin@12345');
    await amb.req('post', '/auth/login', undefined, { email: 'x@teste.com', senha: 'errada' }).expect(401);
    await amb.req('post', '/cursos', amb.admin, { nome: '' }).expect(400);
    await amb.req('delete', '/cursos/999999', amb.admin).expect(404);
    expect((await listar()).total).toBe(antes);
  });

  it('só o admin vê, com filtro por área e por pessoa', async () => {
    const aluno = await amb.aluno(cursoId);
    await amb.matricular(aluno.token, (await amb.turma((await amb.disciplina(cursoId)).id)).id).expect(201);
    await amb.req('get', '/auditoria', aluno.token).expect(403);

    const cursos = await listar('&area=cursos');
    expect(cursos.total).toBeGreaterThan(0);
    expect(cursos.itens.every((r) => r.rota.startsWith('/cursos'))).toBe(true);

    const doAluno = await listar(`&busca=${encodeURIComponent(aluno.email.toUpperCase())}`);
    expect(doAluno.itens.length).toBeGreaterThan(0);
    expect(doAluno.itens.every((r) => r.usuarioEmail === aluno.email)).toBe(true);

    await amb.req('get', '/auditoria?area=nada', amb.admin).expect(400);
  });
});
