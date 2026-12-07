import { ConfigService } from '@nestjs/config';
import { EmailService } from '../src/modules/email/email.service';
import { emailDeResultado } from '../src/modules/matricula/email-resultado';
import { Matricula } from '../src/modules/matricula/matricula.entity';
import { SituacaoMatricula } from '../src/modules/matricula/situacao-matricula.enum';
import { Ambiente } from './ambiente';

const configCom = (valores: Record<string, string>) =>
  ({ get: (chave: string, padrao?: string) => valores[chave] ?? padrao }) as unknown as ConfigService;

const email = { para: 'ana@teste.com', assunto: 'Assunto', texto: 'texto', html: '<p>html</p>' };

describe('EmailService (Resend)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('sem RESEND_API_KEY, não chama a internet', async () => {
    const fetch = jest.spyOn(global, 'fetch');
    expect(await new EmailService(configCom({})).enviar(email)).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('com a chave, envia para a API do Resend com remetente, destinatário e conteúdo', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{"id":"1"}', { status: 200 }));
    const servico = new EmailService(configCom({ RESEND_API_KEY: 're_teste', EMAIL_REMETENTE: 'Escola <avisos@escola.com>' }));

    expect(await servico.enviar(email)).toBe(true);
    const [url, opcoes] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(opcoes.headers).toMatchObject({ Authorization: 'Bearer re_teste' });
    expect(JSON.parse(opcoes.body as string)).toEqual({
      from: 'Escola <avisos@escola.com>',
      to: ['ana@teste.com'],
      subject: 'Assunto',
      text: 'texto',
      html: '<p>html</p>',
    });
  });

  it('recusa do Resend ou falha de rede viram false, sem lançar erro', async () => {
    const servico = new EmailService(configCom({ RESEND_API_KEY: 're_teste' }));
    jest.spyOn(servico['logger'], 'warn').mockImplementation(() => undefined);

    jest.spyOn(global, 'fetch').mockResolvedValueOnce(new Response('domínio não verificado', { status: 403 }));
    expect(await servico.enviar(email)).toBe(false);

    jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('sem internet'));
    expect(await servico.enviar(email)).toBe(false);
  });
});

describe('emailDeResultado', () => {
  const matricula = (nome: string, situacao: SituacaoMatricula) =>
    ({
      id: 1,
      situacao,
      aluno: { usuario: { nome, email: 'ana@teste.com' } },
      turma: { periodoLetivo: '2026.1', disciplina: { codigo: 'MAT101', nome: 'Cálculo I' } },
    }) as unknown as Matricula;

  it('assunto, destinatário, resultado e link para o histórico', () => {
    const e = emailDeResultado(matricula('Ana Souza', SituacaoMatricula.APROVADO), 'https://site.teste');
    expect(e).toMatchObject({ para: 'ana@teste.com', assunto: 'Resultado em MAT101: Aprovado' });
    expect(e.texto).toContain('Olá, Ana!');
    expect(e.texto).toContain('MAT101 · Cálculo I (2026.1): Aprovado');
    expect(e.html).toContain('href="https://site.teste/aluno/historico"');
  });

  it('nome com HTML vira texto no e-mail', () => {
    const e = emailDeResultado(matricula('<script>x</script> Silva', SituacaoMatricula.REPROVADO));
    expect(e.html).not.toContain('<script>');
    expect(e.html).toContain('&lt;script&gt;');
    expect(e.html).not.toContain('href='); // sem site, sem link
  });
});

describe('Aviso de resultado ao aluno', () => {
  let amb: Ambiente;
  let enviar: jest.SpyInstance;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    await amb.periodoAberto();
    enviar = jest.spyOn(amb.servico(EmailService), 'enviar');
  });
  beforeEach(() => enviar.mockReset().mockResolvedValue(true));
  afterAll(() => amb?.encerrar());

  /** O envio não bloqueia a resposta: espera ele acontecer (ou não) por um instante. */
  const aguardarEnvios = () => new Promise((r) => setTimeout(r, 100));

  const matriculaNova = async () => {
    const cursoId = (await amb.curso()).id;
    const turma = await amb.turma((await amb.disciplina(cursoId)).id);
    const aluno = await amb.aluno(cursoId);
    const { body } = await amb.matricular(aluno.token, turma.id).expect(201);
    return { id: body.id as number, email: aluno.email };
  };

  it('aprovar ou reprovar manda um e-mail para o aluno', async () => {
    const { id, email: para } = await matriculaNova();
    await amb.lancar(id, 'APROVADO');
    await aguardarEnvios();
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0]).toMatchObject({ para, assunto: expect.stringMatching(/: Aprovado$/) });
    expect(enviar.mock.calls[0][0].html).toContain('https://site.teste/aluno/historico');
  });

  it('repetir o mesmo resultado ou reabrir a matrícula não manda e-mail', async () => {
    const { id } = await matriculaNova();
    await amb.lancar(id, 'REPROVADO');
    await amb.lancar(id, 'REPROVADO');
    await amb.lancar(id, 'MATRICULADO');
    await aguardarEnvios();
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('se o e-mail falhar, o resultado fica lançado do mesmo jeito', async () => {
    enviar.mockRejectedValue(new Error('Resend fora do ar'));
    const { id } = await matriculaNova();
    const r = await amb.lancar(id, 'APROVADO');
    expect(r.body.situacao).toBe('APROVADO');
  });
});
