import { EmailService } from '../src/modules/email/email.service';
import { Ambiente, SENHA } from './ambiente';

describe('Importação de alunos pela planilha', () => {
  let amb: Ambiente;
  let sigla: string;
  let enviar: jest.SpyInstance;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    sigla = (await amb.curso()).sigla;
    await amb.criar('/alunos', { nome: 'Já Existe', email: 'existe@teste.com', senha: SENHA, ra: 'R-EXISTE', cursoId: (await amb.curso()).id });
    enviar = jest.spyOn(amb.servico(EmailService), 'enviar');
  });
  beforeEach(() => enviar.mockReset().mockResolvedValue(true));
  afterAll(() => amb?.encerrar());

  const importar = (alunos: object[], enviarConvite = false) =>
    amb.req('post', '/alunos/importar', amb.admin, { alunos, enviarConvite });
  const linha = (n: string, dados: object = {}) => ({ nome: `Aluno ${n}`, email: `imp${n}@teste.com`, ra: `IMP${n}`, curso: sigla, ...dados });
  const buscar = async (busca: string) => (await amb.req('get', `/alunos?busca=${busca}`, amb.admin).expect(200)).body;

  it('importa todos, com a sigla do curso em qualquer caixa e e-mail em minúsculas', async () => {
    const r = await importar([linha('1'), linha('2', { email: 'IMP2@Teste.com', curso: sigla.toLowerCase() })]).expect(201);
    expect(r.body).toEqual({ importados: 2, convites: 0 });
    const { itens } = await buscar('IMP');
    expect(itens.map((a: { usuario: { email: string } }) => a.usuario.email).sort()).toEqual(['imp1@teste.com', 'imp2@teste.com']);
  });

  it('com qualquer erro, não importa nada e diz a linha de cada erro', async () => {
    const r = await importar([
      linha('10'),
      linha('11', { email: 'nao-e-email' }),
      linha('12', { curso: 'XYZ' }),
      linha('13', { email: 'existe@teste.com' }),
      linha('14', { ra: 'IMP10' }),
      linha('15', { nome: '' }),
    ]).expect(400);
    expect(r.body.message).toBe('A planilha tem 5 erros. Nenhum aluno foi importado.');
    expect(r.body.erros).toEqual([
      { linha: 3, mensagem: 'E-mail inválido: nao-e-email' },
      { linha: 4, mensagem: expect.stringMatching(/^Curso XYZ não cadastrado/) },
      { linha: 5, mensagem: 'Já existe um usuário com o e-mail existe@teste.com' },
      { linha: 6, mensagem: 'RA IMP10 repetido (já está na linha 2)' },
      { linha: 7, mensagem: 'Nome em branco' },
    ]);
    expect((await buscar('IMP10')).total).toBe(0);
  });

  it('ninguém entra com senha conhecida; o convite por e-mail cria a senha', async () => {
    const r = await importar([linha('20')], true).expect(201);
    expect(r.body).toEqual({ importados: 1, convites: 1 });
    await amb.req('post', '/auth/login', undefined, { email: 'imp20@teste.com', senha: SENHA }).expect(401);

    for (let i = 0; i < 50 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 20));
    const { para, assunto, html } = enviar.mock.calls[0][0];
    expect({ para, assunto }).toEqual({ para: 'imp20@teste.com', assunto: 'Seu acesso à Rematrícula' });
    const token = new URL(/href="([^"]+convite=1)"/.exec(html)![1].replaceAll('&amp;', '&')).searchParams.get('token');

    await amb.req('post', '/auth/redefinir-senha', undefined, { token, novaSenha: 'MinhaSenha#2026' }).expect(204);
    await amb.login('imp20@teste.com', 'MinhaSenha#2026');
  });

  it('o convite de 7 dias não impede pedir um link novo pelo "Esqueci minha senha"', async () => {
    await importar([linha('30')], true).expect(201);
    for (let i = 0; i < 50 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 20));
    await amb.req('post', '/auth/esqueci-senha', undefined, { email: 'imp30@teste.com' }).set('CF-Connecting-IP', '192.0.2.200').expect(202);
    for (let i = 0; i < 50 && enviar.mock.calls.length < 2; i++) await new Promise((r) => setTimeout(r, 20));
    expect(enviar.mock.calls.map((c) => c[0].assunto)).toEqual(['Seu acesso à Rematrícula', 'Redefinição de senha']);
  });

  it('só o admin importa, e a planilha precisa ter ao menos um aluno', async () => {
    const aluno = await amb.login('existe@teste.com');
    await amb.req('post', '/alunos/importar', aluno, { alunos: [linha('40')] }).expect(403);
    await importar([]).expect(400);
  });
});
