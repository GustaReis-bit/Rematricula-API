import { JwtService } from '@nestjs/jwt';
import { Ambiente, SENHA } from './ambiente';

describe('Autenticação e permissões', () => {
  let amb: Ambiente;
  let cursoId: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    cursoId = (await amb.curso()).id;
  });
  afterAll(() => amb?.encerrar());

  describe('login', () => {
    it('recusa senha errada e e-mail inexistente com a mesma mensagem', async () => {
      const { email } = await amb.aluno(cursoId);
      const errada = await amb.req('post', '/auth/login', undefined, { email, senha: 'errada' }).expect(401);
      const inexistente = await amb.req('post', '/auth/login', undefined, { email: 'x@teste.com', senha: 'errada' }).expect(401);
      expect(inexistente.body.message).toBe(errada.body.message);
    });

    it('bloqueia com 429 depois de 5 erros, sem afetar outras contas', async () => {
      const alvo = await amb.aluno(cursoId);
      const outro = await amb.aluno(cursoId);
      for (let i = 0; i < 5; i++) {
        await amb.req('post', '/auth/login', undefined, { email: alvo.email, senha: 'errada' }).expect(401);
      }
      await amb.req('post', '/auth/login', undefined, { email: alvo.email.toUpperCase(), senha: SENHA }).expect(429);
      await amb.login(outro.email);
    });

    it('atrás do proxy, o bloqueio vale por IP do visitante, e inventar um IP não o contorna', async () => {
      const { email } = await amb.aluno(cursoId);
      // O proxy acrescenta o IP real no fim; o que vem antes foi o visitante que escreveu
      const tentar = (senha: string, encaminhado: string) =>
        amb.req('post', '/auth/login', undefined, { email, senha }).set('X-Forwarded-For', encaminhado);

      for (let i = 0; i < 5; i++) await tentar('errada', `9.9.9.${i}, 203.0.113.1`).expect(401);
      await tentar(SENHA, '8.8.8.8, 203.0.113.1').expect(429);
      await tentar(SENHA, '203.0.113.2').expect(200);
    });

    it('com o cabeçalho do provedor, ele define o IP e o X-Forwarded-For é ignorado', async () => {
      const { email } = await amb.aluno(cursoId);
      const tentar = (senha: string, ip: string, encaminhado: string) =>
        amb
          .req('post', '/auth/login', undefined, { email, senha })
          .set('CF-Connecting-IP', ip)
          .set('X-Forwarded-For', encaminhado);

      // Como no Render: o proxy muda a cada pedido, mas o visitante é o mesmo
      for (let i = 0; i < 5; i++) await tentar('errada', '198.51.100.7', `10.0.0.${i}`).expect(401);
      await tentar(SENHA, '198.51.100.7', '10.0.0.99').expect(429);
      await tentar(SENHA, '198.51.100.8', '10.0.0.1').expect(200);
    });
  });

  it('/status é público', async () => {
    await amb.req('get', '/status').expect(200, { status: 'ok' });
  });

  it('CORS libera só o endereço do site', async () => {
    const origem = async (site: string) =>
      (await amb.req('get', '/cursos').set('Origin', site)).headers['access-control-allow-origin'];
    expect(await origem('https://site.teste')).toBe('https://site.teste');
    expect(await origem('https://outro.teste')).toBeUndefined();
  });

  it('responde com os cabeçalhos de segurança', async () => {
    const { headers } = await amb.req('get', '/status');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();
  });

  describe('token', () => {
    it('é exigido nas rotas', () => amb.req('get', '/cursos').expect(401));

    it('assinado com outro segredo é recusado', async () => {
      const forjado = new JwtService({ secret: 'supersecret_jwt_key' }).sign({ sub: 1, role: 'admin' });
      await amb.req('get', '/cursos', forjado).expect(401);
    });

    it('deixa de valer quando o aluno é excluído', async () => {
      const aluno = await amb.aluno(cursoId);
      await amb.req('delete', `/alunos/${aluno.id}`, amb.admin).expect(204);
      await amb.req('get', '/auth/me', aluno.token).expect(401);
    });
  });

  describe('perfis', () => {
    it.each([
      ['post', '/cursos'],
      ['post', '/periodos'],
      ['post', '/turmas'],
      ['post', '/admins'],
      ['get', '/admins'],
      ['delete', '/admins/1'],
      ['get', '/alunos'],
      ['get', '/matriculas'],
      ['patch', '/matriculas/1/situacao'],
      ['delete', '/cursos/1'],
    ] as const)('aluno não acessa %s %s', async (metodo, caminho) => {
      const { token } = await amb.aluno(cursoId);
      await amb.req(metodo, caminho, token).expect(403);
    });

    it('admin não acessa as rotas do aluno', async () => {
      await amb.req('get', '/alunos/me', amb.admin).expect(403);
      await amb.matricular(amb.admin, 1).expect(403);
    });
  });

  describe('senha', () => {
    it('nunca aparece nas respostas', async () => {
      const aluno = await amb.criar('/alunos', { nome: 'Ana', email: 'ana@teste.com', senha: SENHA, ra: 'ANA', cursoId });
      const admin = await amb.criar('/admins', { nome: 'Secretaria', email: 'sec@teste.com', senha: SENHA });
      const lista = await amb.req('get', '/alunos', amb.admin).expect(200);
      const admins = await amb.req('get', '/admins', amb.admin).expect(200);
      expect(JSON.stringify([aluno, admin, lista.body, admins.body])).not.toMatch(/senha|\$2[aby]\$/);
    });

    it('troca exige a senha atual e passa a valer no próximo login', async () => {
      const { email, token } = await amb.aluno(cursoId);
      const trocar = (senhaAtual: string, novaSenha: string) =>
        amb.req('patch', '/auth/senha', token, { senhaAtual, novaSenha });

      await trocar('errada', 'NovaSenha@123').expect(400);
      await trocar(SENHA, 'curta').expect(400);
      await trocar(SENHA, SENHA).expect(400);
      const troca = await trocar(SENHA, 'NovaSenha@123').expect(200);
      expect(troca.body.access_token).toEqual(expect.any(String));

      await amb.req('post', '/auth/login', undefined, { email, senha: SENHA }).expect(401);
      await amb.login(email, 'NovaSenha@123');
    });

    it('trocar a senha encerra as sessões antigas e mantém a atual com o token novo', async () => {
      const { email, token } = await amb.aluno(cursoId);
      const outroAparelho = await amb.login(email);

      const troca = await amb.req('patch', '/auth/senha', token, { senhaAtual: SENHA, novaSenha: 'NovaSenha@123' }).expect(200);

      for (const antigo of [token, outroAparelho]) {
        const r = await amb.req('get', '/auth/me', antigo).expect(401);
        expect(r.body.message).toMatch(/senha foi alterada/);
      }
      const me = await amb.req('get', '/auth/me', troca.body.access_token).expect(200);
      expect(me.body.email).toBe(email);
      await amb.req('get', '/alunos/me', troca.body.access_token).expect(200); // o token novo mantém o alunoId
    });

    it('admin trocar a senha do aluno encerra as sessões do aluno', async () => {
      const { id, token } = await amb.aluno(cursoId);

      await amb.req('patch', `/alunos/${id}`, amb.admin, { senha: 'NovaSenha@123' }).expect(200);
      await amb.req('get', '/alunos/me', token).expect(401);
    });

    it('editar o aluno sem mudar a senha não encerra a sessão dele', async () => {
      const { id, token } = await amb.aluno(cursoId);

      await amb.req('patch', `/alunos/${id}`, amb.admin, { nome: 'Outro Nome' }).expect(200);
      await amb.req('get', '/alunos/me', token).expect(200);
    });
  });
});
