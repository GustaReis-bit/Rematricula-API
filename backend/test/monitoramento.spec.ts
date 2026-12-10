import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { CursoService } from '../src/modules/curso/curso.service';
import { EmailService } from '../src/modules/email/email.service';
import { AlertaService } from '../src/modules/monitoramento/alerta.service';
import { Ambiente } from './ambiente';

describe('Monitoramento', () => {
  let amb: Ambiente;
  let enviar: jest.SpyInstance;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    enviar = jest.spyOn(amb.servico(EmailService), 'enviar');
    // O erro vai para o log de propósito; aqui ele só atrapalharia a leitura
    jest.spyOn(amb.servico(AlertaService)['logger'], 'error').mockImplementation(() => undefined);
    jest.spyOn(amb.servico(AlertaService)['logger'], 'warn').mockImplementation(() => undefined);
  });
  beforeEach(() => {
    enviar.mockReset().mockResolvedValue(true);
    amb.servico(AlertaService)['ultimoAviso'].clear();
    amb.servico(AlertaService)['avisosNaHora'] = [];
  });
  afterAll(() => amb?.encerrar());

  const quebrarListaDeCursos = (mensagem = 'Cannot read properties of undefined') =>
    jest.spyOn(amb.servico(CursoService), 'findAll').mockRejectedValueOnce(new TypeError(mensagem));

  it('erro inesperado: responde 500 sem detalhes e avisa por e-mail com rota e pilha', async () => {
    quebrarListaDeCursos();
    const r = await amb.req('get', '/cursos?x=1', amb.admin).expect(500);
    expect(r.body).toEqual({ statusCode: 500, message: 'Internal server error' });

    expect(enviar).toHaveBeenCalledTimes(1);
    const email = enviar.mock.calls[0][0];
    expect(email).toMatchObject({ para: 'alertas@teste.com', assunto: '[Rematrícula] Erro inesperado: TypeError' });
    expect(email.texto).toContain('em GET /cursos');
    expect(email.texto).not.toContain('x=1'); // a query string pode ter dados: fica de fora
    expect(email.texto).toContain('Cannot read properties of undefined');
    expect(email.texto).toMatch(/at .*curso|monitoramento\.spec/); // a pilha vai junto
  });

  it('o mesmo erro repetido avisa uma vez só; um erro diferente avisa de novo', async () => {
    for (let i = 0; i < 3; i++) {
      quebrarListaDeCursos();
      await amb.req('get', '/cursos', amb.admin).expect(500);
    }
    expect(enviar).toHaveBeenCalledTimes(1);
    quebrarListaDeCursos('outro problema');
    await amb.req('get', '/cursos', amb.admin).expect(500);
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it('erros esperados (400, 401, 404, 409) não avisam ninguém', async () => {
    await amb.req('get', '/cursos/999999', amb.admin).expect(404);
    await amb.req('post', '/cursos', amb.admin, { nome: '' }).expect(400);
    await amb.req('get', '/cursos').expect(401);
    const curso = await amb.curso();
    await amb.req('post', '/cursos', amb.admin, { nome: 'Outro', sigla: curso.sigla }).expect(409);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('/status/banco confere o banco; fora do ar, responde 503 e avisa', async () => {
    await amb.req('get', '/status/banco').expect(200, { status: 'ok', banco: 'ok' });

    jest.spyOn(amb.servico(DataSource), 'query').mockRejectedValueOnce(Object.assign(new Error('connect ETIMEDOUT'), { code: 'ETIMEDOUT' }));
    const r = await amb.req('get', '/status/banco').expect(503);
    expect(r.body.message).toBe('O banco de dados não está respondendo');
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0].assunto).toBe('[Rematrícula] Banco de dados indisponível');
  });
});

describe('AlertaService', () => {
  const criar = (valores: Record<string, string>) => {
    const config = { get: (chave: string) => valores[chave] } as unknown as ConfigService;
    const email = { enviar: jest.fn().mockResolvedValue(true) };
    const servico = new AlertaService(config, email as unknown as EmailService);
    jest.spyOn(servico['logger'], 'error').mockImplementation(() => undefined);
    return { servico, email };
  };

  it('sem ALERTA_EMAIL, só registra no log', () => {
    const { servico, email } = criar({});
    servico.registrar('erro', new Error('x'));
    expect(servico['logger'].error).toHaveBeenCalled();
    expect(email.enviar).not.toHaveBeenCalled();
  });

  it('numa pane com erros variados, manda no máximo 10 e-mails por hora', () => {
    const { servico, email } = criar({ ALERTA_EMAIL: 'a@b.com' });
    for (let i = 0; i < 25; i++) servico.registrar('erro', new Error(`erro ${i}`));
    expect(email.enviar).toHaveBeenCalledTimes(10);
  });

  it('nome com HTML vira texto no e-mail', () => {
    const { servico, email } = criar({ ALERTA_EMAIL: 'a@b.com' });
    servico.registrar('erro', new Error('<img src=x onerror=alert(1)>'));
    expect(email.enviar.mock.calls[0][0].html).not.toContain('<img');
  });
});
