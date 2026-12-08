import { createHash } from 'node:crypto';
import { EmailService } from '../src/modules/email/email.service';
import { INTERVALO_ENTRE_LINKS_MS, VALIDADE_LINK_MINUTOS } from '../src/modules/auth/auth.service';
import { UsuarioService } from '../src/modules/usuario/usuario.service';
import { Ambiente, SENHA } from './ambiente';

describe('Esqueci minha senha', () => {
  let amb: Ambiente;
  let cursoId: number;
  let enviar: jest.SpyInstance;
  let ip = 0;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    cursoId = (await amb.curso()).id;
    enviar = jest.spyOn(amb.servico(EmailService), 'enviar');
  });
  beforeEach(() => enviar.mockReset().mockResolvedValue(true));
  afterAll(() => amb?.encerrar());

  /** Cada teste usa um IP próprio, para o limite de pedidos de um não afetar o outro. */
  const pedir = (email: string, deIp = `192.0.2.${++ip}`) =>
    amb.req('post', '/auth/esqueci-senha', undefined, { email }).set('CF-Connecting-IP', deIp);
  const redefinir = (token: string, novaSenha: string) =>
    amb.req('post', '/auth/redefinir-senha', undefined, { token, novaSenha });

  /** O e-mail sai depois da resposta: espera ele sair e devolve o código do link. */
  async function tokenEnviado(): Promise<string> {
    for (let i = 0; i < 50 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 20));
    const { html } = enviar.mock.calls.at(-1)[0];
    const link = /href="(https:\/\/site\.teste\/redefinir-senha\?token=[^"]+)"/.exec(html)![1];
    return new URL(link).searchParams.get('token')!;
  }
  const aguardar = () => new Promise((r) => setTimeout(r, 150));

  it('manda o link por e-mail e a senha nova passa a valer; a antiga, não', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    const token = await tokenEnviado();
    expect(enviar.mock.calls[0][0]).toMatchObject({ para: aluno.email, assunto: 'Redefinição de senha' });

    await redefinir(token, 'SenhaNova#2026').expect(204);
    await amb.login(aluno.email, 'SenhaNova#2026');
    await amb.req('post', '/auth/login', undefined, { email: aluno.email, senha: SENHA }).expect(401);
    // As sessões abertas com a senha antiga são encerradas
    await amb.req('get', '/auth/me', aluno.token).expect(401);
  });

  it('o link só vale uma vez', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    const token = await tokenEnviado();
    await redefinir(token, 'SenhaNova#2026').expect(204);
    const r = await redefinir(token, 'OutraSenha#2026').expect(400);
    expect(r.body.message).toMatch(/expirou ou já foi usado/);
  });

  it('link vencido ou inventado é recusado', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    const token = await tokenEnviado();
    // Faz o link vencer: mesmo código, prazo no passado
    const usuarios = amb.servico(UsuarioService);
    const { id } = (await usuarios.findParaRedefinicao(aluno.email))!;
    await usuarios.salvarTokenRedefinicao(id, createHash('sha256').update(token).digest('hex'), new Date(Date.now() - 1000));
    await redefinir(token, 'SenhaNova#2026').expect(400);
    await redefinir('codigo-inventado', 'SenhaNova#2026').expect(400);
    await amb.login(aluno.email); // a senha continua a mesma
  });

  it('e-mail que não existe recebe a mesma resposta, e nada é enviado', async () => {
    await pedir('ninguem@teste.com').expect(202);
    await aguardar();
    expect(enviar).not.toHaveBeenCalled();
  });

  it('não manda outro link logo em seguida, mas manda depois do intervalo', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    await tokenEnviado();
    await pedir(aluno.email).expect(202);
    await aguardar();
    expect(enviar).toHaveBeenCalledTimes(1);

    // Simula o primeiro link enviado há mais tempo que o intervalo
    const usuario = (await amb.servico(UsuarioService).findParaRedefinicao(aluno.email))!;
    const enviadoHa = INTERVALO_ENTRE_LINKS_MS + 1000;
    await amb
      .servico(UsuarioService)
      .salvarTokenRedefinicao(usuario.id, 'x'.repeat(64), new Date(Date.now() + VALIDADE_LINK_MINUTOS * 60_000 - enviadoHa));
    await pedir(aluno.email).expect(202);
    await aguardar();
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it('trocar a senha pelo perfil invalida um link pedido antes', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    const token = await tokenEnviado();
    await amb.req('patch', '/auth/senha', aluno.token, { senhaAtual: SENHA, novaSenha: 'PeloPerfil#2026' }).expect(200);
    await redefinir(token, 'SenhaNova#2026').expect(400);
  });

  it('recusa senha de exemplo e senha curta, sem gastar o link', async () => {
    const aluno = await amb.aluno(cursoId);
    await pedir(aluno.email).expect(202);
    const token = await tokenEnviado();
    await redefinir(token, 'Admin@12345').expect(400);
    await redefinir(token, 'curta').expect(400);
    await redefinir(token, 'SenhaNova#2026').expect(204);
  });

  it('limita a 5 pedidos a cada 15 minutos por IP', async () => {
    for (let i = 0; i < 5; i++) await pedir(`qualquer${i}@teste.com`, '198.51.100.50').expect(202);
    const r = await pedir('qualquer@teste.com', '198.51.100.50').expect(429);
    expect(r.body.message).toMatch(/^Muitos pedidos de redefinição de senha/);
    await pedir('qualquer@teste.com', '198.51.100.51').expect(202);
  });
});
