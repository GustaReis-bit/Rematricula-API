import { Ambiente, emDias } from './ambiente';

describe('Regras de matrícula', () => {
  let amb: Ambiente;
  let cursoId: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    await amb.periodoAberto();
    cursoId = (await amb.curso()).id;
  });
  afterAll(() => amb?.encerrar());

  const novaTurma = async (dados: object = {}) => amb.turma((await amb.disciplina(cursoId)).id, dados);

  it('matricula em turma disponível e ocupa uma vaga', async () => {
    const { token } = await amb.aluno(cursoId);
    const turma = await novaTurma({ vagas: 10 });
    const r = await amb.matricular(token, turma.id).expect(201);
    expect(r.body.situacao).toBe('MATRICULADO');
    const depois = await amb.req('get', `/turmas/${turma.id}`, token).expect(200);
    expect(depois.body.vagasDisponiveis).toBe(9);
  });

  it('a lista de turmas conta os matriculados de cada uma', async () => {
    const cheia = await novaTurma({ vagas: 2 });
    const vazia = await novaTurma({ vagas: 5 });
    for (let i = 0; i < 2; i++) await amb.matricular((await amb.aluno(cursoId)).token, cheia.id).expect(201);

    const { body } = await amb.req('get', `/turmas?cursoId=${cursoId}`, amb.admin).expect(200);
    const porId = new Map(body.map((t: { id: number }) => [t.id, t]));
    expect(porId.get(cheia.id)).toMatchObject({ matriculados: 2, vagasDisponiveis: 0 });
    expect(porId.get(vazia.id)).toMatchObject({ matriculados: 0, vagasDisponiveis: 5 });
  });

  it('admin filtra matrículas por um campo só (turma ou período)', async () => {
    const turma = await novaTurma();
    await amb.matricular((await amb.aluno(cursoId)).token, turma.id).expect(201);

    const porTurma = await amb.req('get', `/matriculas?turmaId=${turma.id}`, amb.admin).expect(200);
    expect(porTurma.body).toHaveLength(1);
    // Nome, RA e curso do aluno vêm junto: o admin exporta essa lista em CSV
    expect(porTurma.body[0].aluno).toMatchObject({ ra: expect.any(String), usuario: { nome: expect.any(String) }, curso: { id: cursoId } });
    const porPeriodo = await amb.req('get', `/matriculas?periodoLetivo=${turma.periodoLetivo}`, amb.admin).expect(200);
    expect(porPeriodo.body.length).toBeGreaterThanOrEqual(1);
    const porSituacao = await amb.req('get', '/matriculas?situacao=MATRICULADO', amb.admin).expect(200);
    expect(porSituacao.body.length).toBeGreaterThanOrEqual(1);
  });

  it('turma inexistente responde 404', async () => {
    const { token } = await amb.aluno(cursoId);
    await amb.matricular(token, 999_999).expect(404);
  });

  it('recusa disciplina de outro curso', async () => {
    const { token } = await amb.aluno(cursoId);
    const outro = await amb.curso();
    const turma = await amb.turma((await amb.disciplina(outro.id)).id);
    const r = await amb.matricular(token, turma.id).expect(400);
    expect(r.body.message).toMatch(/não pertence ao curso/);
  });

  describe('pré-requisitos', () => {
    it('só libera depois da aprovação; estar cursando ou reprovar não basta', async () => {
      const { token } = await amb.aluno(cursoId);
      // Uma disciplina extra deixa os IDs de pré-requisito e de disciplina diferentes (o bug antigo os confundia)
      await amb.disciplina(cursoId);
      const base = await amb.disciplina(cursoId);
      const avancada = await amb.disciplina(cursoId);
      await amb.criar('/prerequisitos', { disciplinaId: avancada.id, requisitoId: base.id });
      const turmaBase = await amb.turma(base.id);
      const turmaAvancada = await amb.turma(avancada.id, { diaSemana: 'TERCA' });

      const r = await amb.matricular(token, turmaAvancada.id).expect(400);
      expect(r.body.message).toContain(base.codigo);

      const { body: matricula } = await amb.matricular(token, turmaBase.id).expect(201);
      await amb.matricular(token, turmaAvancada.id).expect(400);
      await amb.lancar(matricula.id, 'REPROVADO');
      await amb.matricular(token, turmaAvancada.id).expect(400);
      await amb.lancar(matricula.id, 'APROVADO');
      await amb.matricular(token, turmaAvancada.id).expect(201);
    });
  });

  describe('repetição', () => {
    it('não aceita duas turmas da mesma disciplina, nem refazer a já aprovada', async () => {
      const { token } = await amb.aluno(cursoId);
      const disciplina = await amb.disciplina(cursoId);
      const a = await amb.turma(disciplina.id);
      const b = await amb.turma(disciplina.id, { diaSemana: 'SEXTA' });

      const { body: matricula } = await amb.matricular(token, a.id).expect(201);
      await amb.matricular(token, a.id).expect(409);
      await amb.matricular(token, b.id).expect(409);
      await amb.lancar(matricula.id, 'APROVADO');
      await amb.matricular(token, b.id).expect(409);
    });

    it('quem reprovou pode cursar de novo em outra turma', async () => {
      const { token } = await amb.aluno(cursoId);
      const disciplina = await amb.disciplina(cursoId);
      const a = await amb.turma(disciplina.id);
      const b = await amb.turma(disciplina.id);
      const { body: matricula } = await amb.matricular(token, a.id).expect(201);
      await amb.lancar(matricula.id, 'REPROVADO');
      await amb.matricular(token, b.id).expect(201);
    });
  });

  describe('vagas', () => {
    it('com vários alunos disputando a última vaga ao mesmo tempo, só um entra', async () => {
      const turma = await novaTurma({ vagas: 1 });
      const alunos = await Promise.all(Array.from({ length: 5 }, () => amb.aluno(cursoId)));
      const respostas = await Promise.all(alunos.map((a) => amb.matricular(a.token, turma.id)));
      expect(respostas.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
    });

    it('cancelar devolve a vaga', async () => {
      const turma = await novaTurma({ vagas: 1 });
      const [a, b] = [await amb.aluno(cursoId), await amb.aluno(cursoId)];
      const { body: matricula } = await amb.matricular(a.token, turma.id).expect(201);
      await amb.matricular(b.token, turma.id).expect(409);
      await amb.req('delete', `/matriculas/${matricula.id}`, a.token).expect(204);
      await amb.matricular(b.token, turma.id).expect(201);
    });
  });

  describe('choque de horário', () => {
    it.each([
      ['mesmo horário', { horaInicio: '19:00', horaFim: '21:00' }, 409],
      ['sobreposição parcial', { horaInicio: '20:00', horaFim: '22:00' }, 409],
      ['uma dentro da outra', { horaInicio: '19:30', horaFim: '20:30' }, 409],
      ['aula logo em seguida', { horaInicio: '21:00', horaFim: '22:00' }, 201],
      ['aula logo antes', { horaInicio: '17:00', horaFim: '19:00' }, 201],
      ['outro dia', { diaSemana: 'QUARTA' }, 201],
    ])('%s', async (_, dados, esperado) => {
      const { token } = await amb.aluno(cursoId);
      const [primeira, segunda] = [await novaTurma(), await novaTurma(dados)];
      await amb.matricular(token, primeira.id).expect(201);
      await amb.matricular(token, segunda.id).expect(esperado);
    });
  });

  describe('cancelamento', () => {
    it('aluno não cancela matrícula de outro, nem uma já finalizada', async () => {
      const [dono, outro] = [await amb.aluno(cursoId), await amb.aluno(cursoId)];
      const { body: matricula } = await amb.matricular(dono.token, (await novaTurma()).id).expect(201);
      await amb.req('delete', `/matriculas/${matricula.id}`, outro.token).expect(403);
      await amb.lancar(matricula.id, 'APROVADO');
      await amb.req('delete', `/matriculas/${matricula.id}`, dono.token).expect(400);
    });
  });

  describe('carga horária máxima do período', () => {
    const limitar = (cargaHorariaMaxima: number | null) =>
      amb.req('patch', '/periodos/2026.1', amb.admin, { cargaHorariaMaxima }).expect(200);
    afterEach(() => limitar(null));
    // Disciplinas de 60h, cada turma num dia, para não haver choque de horário
    const turmasEmDias = (...dias: string[]) => Promise.all(dias.map((diaSemana) => novaTurma({ diaSemana })));

    it('recusa a matrícula que passaria do limite; cancelar libera de novo', async () => {
      await limitar(120);
      const { token } = await amb.aluno(cursoId);
      const [a, b, c] = await turmasEmDias('SEGUNDA', 'TERCA', 'QUARTA');
      const { body: primeira } = await amb.matricular(token, a.id).expect(201);
      await amb.matricular(token, b.id).expect(201);

      const r = await amb.matricular(token, c.id).expect(409);
      expect(r.body.message).toBe(`Limite de carga horária do período: 120h. Você já tem 120h, e ${c.disciplina.codigo} soma 60h.`);

      await amb.req('delete', `/matriculas/${primeira.id}`, token).expect(204);
      await amb.matricular(token, c.id).expect(201);
    });

    it('dois pedidos do mesmo aluno ao mesmo tempo não furam o limite', async () => {
      await limitar(60);
      const { token } = await amb.aluno(cursoId);
      const turmas = await turmasEmDias('SEGUNDA', 'TERCA', 'QUARTA');
      const respostas = await Promise.all(turmas.map((t) => amb.matricular(token, t.id)));
      expect(respostas.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    });

    it('sem limite (null), não há restrição; o limite precisa ser de pelo menos 1h', async () => {
      const { token } = await amb.aluno(cursoId);
      for (const turma of await turmasEmDias('SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA')) {
        await amb.matricular(token, turma.id).expect(201);
      }
      await amb.req('patch', '/periodos/2026.1', amb.admin, { cargaHorariaMaxima: 0 }).expect(400);
      const { body } = await amb.req('get', '/periodos/atual', token).expect(200);
      expect(body.periodo.cargaHorariaMaxima).toBeNull();
    });
  });

  // Por último: altera o período usado pelos testes acima
  describe('janela de rematrícula', () => {
    const janela = (dados: object) => amb.req('patch', '/periodos/2026.1', amb.admin, dados).expect(200);
    afterEach(() => janela({ inicioRematricula: emDias(-1), fimRematricula: emDias(10), atual: true }));

    it('recusa turma de outro período', async () => {
      const { token } = await amb.aluno(cursoId);
      const r = await amb.matricular(token, (await novaTurma({ periodoLetivo: '2025.2' })).id).expect(400);
      expect(r.body.message).toContain('2026.1');
    });

    it.each([
      ['antes da abertura', { inicioRematricula: emDias(2), fimRematricula: emDias(5) }, /abre em/],
      ['depois do encerramento', { inicioRematricula: emDias(-5), fimRematricula: emDias(-2) }, /encerrada/],
      ['sem período atual', { atual: false }, /Nenhum período/],
    ])('%s: aluno não matricula nem cancela, mas o admin cancela', async (_, dados, mensagem) => {
      const { token } = await amb.aluno(cursoId);
      const { body: matricula } = await amb.matricular(token, (await novaTurma()).id).expect(201);
      const outra = await novaTurma({ diaSemana: 'QUINTA' });
      await janela(dados);

      const r = await amb.matricular(token, outra.id).expect(400);
      expect(r.body.message).toMatch(mensagem);
      await amb.req('delete', `/matriculas/${matricula.id}`, token).expect(400);
      await amb.req('delete', `/matriculas/${matricula.id}`, amb.admin).expect(204);
    });
  });
});
