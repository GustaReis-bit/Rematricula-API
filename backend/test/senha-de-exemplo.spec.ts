import { Ambiente, SENHA } from './ambiente';

/** Em produção, quem entra com uma senha de exemplo só pode trocar a senha. */
describe('Senhas de exemplo', () => {
  let amb: Ambiente;
  let cursoId: number;
  const NOVA = 'Senha-Nova-Segura@2026';

  beforeAll(async () => {
    process.env.BLOQUEAR_SENHAS_DE_EXEMPLO = 'true'; // o mesmo que NODE_ENV=production faz
    amb = await Ambiente.iniciar(); // o admin dos testes usa a senha de exemplo Admin@12345
  });
  afterAll(async () => {
    delete process.env.BLOQUEAR_SENHAS_DE_EXEMPLO;
    await amb?.encerrar();
  });

  it('admin com a senha de exemplo entra, mas só consegue trocar a senha', async () => {
    const me = await amb.req('get', '/auth/me', amb.admin).expect(200);
    expect(me.body.trocarSenha).toBe(true);

    for (const [metodo, caminho, corpo] of [
      ['get', '/cursos', undefined],
      ['post', '/cursos', { nome: 'X', sigla: 'X' }],
      ['get', '/admins', undefined],
    ] as const) {
      const r = await amb.req(metodo, caminho, amb.admin, corpo).expect(403);
      expect(r.body).toMatchObject({ motivo: 'TROCAR_SENHA', message: expect.stringMatching(/senha de exemplo/) });
    }
  });

  it('não aceita trocar por outra senha de exemplo; com uma senha nova, libera tudo', async () => {
    const trocar = (novaSenha: string) => amb.req('patch', '/auth/senha', amb.admin, { senhaAtual: 'Admin@12345', novaSenha });

    const recusa = await trocar(SENHA).expect(400);
    expect(recusa.body.message).toMatch(/senha de exemplo/);

    const { body } = await trocar(NOVA).expect(200);
    amb.admin = body.access_token;
    const me = await amb.req('get', '/auth/me', amb.admin).expect(200);
    expect(me.body.trocarSenha).toBeUndefined();
    cursoId = (await amb.curso()).id;
  });

  it('aluno cadastrado com a senha de exemplo também precisa trocar; com outra senha, não', async () => {
    const comExemplo = await amb.aluno(cursoId); // amb.aluno usa Aluno@12345
    await amb.req('get', '/alunos/me', comExemplo.token).expect(403);
    await amb.matricular(comExemplo.token, 1).expect(403);

    await amb.criar('/alunos', { nome: 'Lia', email: 'lia@teste.com', senha: NOVA, ra: 'LIA', cursoId });
    const token = await amb.login('lia@teste.com', NOVA);
    await amb.req('get', '/alunos/me', token).expect(200);
  });
});
