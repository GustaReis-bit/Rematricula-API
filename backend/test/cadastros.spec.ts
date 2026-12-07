import { Ambiente, emDias, SENHA } from './ambiente';

describe('Cadastros', () => {
  let amb: Ambiente;
  let cursoId: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    cursoId = (await amb.curso()).id;
  });
  afterAll(() => amb?.encerrar());

  const post = (caminho: string, corpo: object) => amb.req('post', caminho, amb.admin, corpo);

  it('ID inválido responde 400 e inexistente responde 404', async () => {
    for (const recurso of ['cursos', 'disciplinas', 'turmas', 'alunos']) {
      await amb.req('get', `/${recurso}/abc`, amb.admin).expect(400);
      await amb.req('get', `/${recurso}/999999`, amb.admin).expect(404);
    }
  });

  it('edição parcial muda só o campo enviado', async () => {
    const curso = await amb.curso();
    const r = await amb.req('patch', `/cursos/${curso.id}`, amb.admin, { nome: 'Novo nome' }).expect(200);
    expect(r.body).toMatchObject({ nome: 'Novo nome', sigla: curso.sigla });

    const disciplina = await amb.disciplina(cursoId);
    const d = await amb.req('patch', `/disciplinas/${disciplina.id}`, amb.admin, { cargaHoraria: 40 }).expect(200);
    expect(d.body).toMatchObject({ codigo: disciplina.codigo, cargaHoraria: 40 });
  });

  it('recusa campos desconhecidos', () => post('/cursos', { nome: 'X', sigla: 'X', extra: 1 }).expect(400));

  it('disciplina fica no curso informado, e não no primeiro da tabela', async () => {
    const outro = await amb.curso();
    const disciplina = await amb.disciplina(outro.id);
    const r = await amb.req('get', `/disciplinas/${disciplina.id}`, amb.admin).expect(200);
    expect(r.body.curso.id).toBe(outro.id);
  });

  it('sigla, código, e-mail e RA repetidos respondem 409', async () => {
    const curso = await amb.curso();
    const disciplina = await amb.disciplina(cursoId);
    await post('/cursos', { nome: 'X', sigla: curso.sigla.toLowerCase() }).expect(409);
    await post('/disciplinas', { codigo: disciplina.codigo, nome: 'X', cargaHoraria: 60, cursoId }).expect(409);

    const aluno = { nome: 'Bia', email: 'bia@teste.com', senha: SENHA, ra: 'BIA', cursoId };
    await post('/alunos', aluno).expect(201);
    await post('/alunos', { ...aluno, ra: 'OUTRO' }).expect(409);
    await post('/alunos', { ...aluno, email: 'outra@teste.com' }).expect(409);
  });

  it('se o cadastro do aluno falha, o usuário de acesso não fica órfão', async () => {
    const aluno = { nome: 'Caio', email: 'caio@teste.com', senha: SENHA, ra: 'CAIO', cursoId };
    await post('/alunos', { ...aluno, cursoId: 999_999 }).expect(404);
    await post('/alunos', aluno).expect(201);
  });

  it('pré-requisito não aceita repetição, a própria disciplina nem ciclo', async () => {
    const [a, b, c] = [await amb.disciplina(cursoId), await amb.disciplina(cursoId), await amb.disciplina(cursoId)];
    const exigir = (disciplinaId: number, requisitoId: number) => post('/prerequisitos', { disciplinaId, requisitoId });
    await exigir(a.id, a.id).expect(400);
    await exigir(b.id, a.id).expect(201);
    await exigir(b.id, a.id).expect(409);
    await exigir(c.id, b.id).expect(201);
    await exigir(a.id, c.id).expect(400); // a → c → b → a
  });

  it('turma valida o horário e não reduz vagas abaixo dos matriculados', async () => {
    await amb.periodoAberto();
    const disciplina = await amb.disciplina(cursoId);
    await expect(amb.turma(disciplina.id, { horaInicio: '21:00', horaFim: '19:00' })).rejects.toThrow('400');
    await expect(amb.turma(disciplina.id, { horaInicio: '9h' })).rejects.toThrow('400');

    const turma = await amb.turma(disciplina.id);
    for (let i = 0; i < 2; i++) await amb.matricular((await amb.aluno(cursoId)).token, turma.id).expect(201);
    await amb.req('patch', `/turmas/${turma.id}`, amb.admin, { vagas: 1 }).expect(400);
    await amb.req('patch', `/turmas/${turma.id}`, amb.admin, { vagas: 2 }).expect(200);
  });

  it('não exclui registros que têm vínculos', async () => {
    const curso = await amb.curso();
    const disciplina = await amb.disciplina(curso.id);
    const turma = await amb.turma(disciplina.id);
    await amb.matricular((await amb.aluno(curso.id)).token, turma.id).expect(201);
    for (const caminho of [`/cursos/${curso.id}`, `/disciplinas/${disciplina.id}`, `/turmas/${turma.id}`, '/periodos/2026.1']) {
      await amb.req('delete', caminho, amb.admin).expect(409);
    }
  });

  it('só um período é o atual', async () => {
    const janela = { inicioRematricula: emDias(0), fimRematricula: emDias(5) };
    await post('/periodos', { codigo: '2027.1', ...janela, atual: true }).expect(201);
    const r = await amb.req('get', '/periodos', amb.admin).expect(200);
    expect(r.body.filter((p: { atual: boolean }) => p.atual).map((p: { codigo: string }) => p.codigo)).toEqual(['2027.1']);
    await post('/periodos', { codigo: '2027.2', inicioRematricula: emDias(5), fimRematricula: emDias(1) }).expect(400);
  });
});
