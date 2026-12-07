import { DataSource } from 'typeorm';
import { Usuario } from '../src/modules/usuario/usuario.entity';
import { UsuarioService } from '../src/modules/usuario/usuario.service';
import { Ambiente, SENHA } from './ambiente';

describe('Exclusão de administradores', () => {
  let amb: Ambiente;
  let meuId: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    meuId = (await amb.req('get', '/auth/me', amb.admin).expect(200)).body.id;
  });
  afterAll(() => amb?.encerrar());

  let sequencia = 0;
  const novoAdmin = async () => {
    const email = `admin${++sequencia}@teste.com`;
    const { id } = await amb.criar('/admins', { nome: `Admin ${sequencia}`, email, senha: SENHA });
    return { id: id as number, email, token: await amb.login(email) };
  };
  const excluir = (id: number, token = amb.admin) => amb.req('delete', `/admins/${id}`, token);

  it('remove o admin e o acesso dele acaba na hora', async () => {
    const outro = await novoAdmin();

    await excluir(outro.id).expect(204);

    await amb.req('get', '/auth/me', outro.token).expect(401);
    await amb.req('post', '/auth/login', undefined, { email: outro.email, senha: SENHA }).expect(401);
    const lista = await amb.req('get', '/admins', amb.admin).expect(200);
    expect(lista.body.map((a: { id: number }) => a.id)).not.toContain(outro.id);
  });

  it('não remove a própria conta', async () => {
    const r = await excluir(meuId).expect(400);
    expect(r.body.message).toMatch(/própria conta/);
  });

  it('não remove alunos nem ids inexistentes por esta rota', async () => {
    const curso = await amb.curso();
    const aluno = await amb.aluno(curso.id);
    const { body: usuarioDoAluno } = await amb.req('get', '/auth/me', aluno.token).expect(200);

    await excluir(usuarioDoAluno.id).expect(404);
    await excluir(999999).expect(404);
    await excluir('abc' as unknown as number).expect(400);
    await amb.req('get', '/alunos/me', aluno.token).expect(200); // o aluno continua lá
  });

  it('dois admins removendo um ao outro ao mesmo tempo: sempre sobra um', async () => {
    // Deixa só dois admins: o principal e um novo
    const { body: admins } = await amb.req('get', '/admins', amb.admin).expect(200);
    for (const a of admins as { id: number }[]) if (a.id !== meuId) await excluir(a.id).expect(204);
    const outro = await novoAdmin();
    const usuarios = amb.servico(UsuarioService);

    // Primeira remoção (eu removo o outro), parada antes do commit, como removerAdmin faria
    const primeira = amb.servico(DataSource).createQueryRunner();
    await primeira.connect();
    await primeira.startTransaction();
    try {
      await primeira.manager.createQueryBuilder(Usuario, 'u').where("u.role = 'admin'").setLock('pessimistic_write').getMany();
      await primeira.manager.delete(Usuario, { id: outro.id });

      // Enquanto isso, o outro tenta me remover: precisa esperar a primeira terminar
      let terminou = false;
      const segunda = usuarios.removerAdmin(meuId, outro.id).finally(() => (terminou = true));
      await new Promise((r) => setTimeout(r, 300));
      expect(terminou).toBe(false);

      await primeira.commitTransaction();
      await expect(segunda).rejects.toThrow('último administrador');
    } finally {
      if (primeira.isTransactionActive) await primeira.rollbackTransaction();
      await primeira.release();
    }
    expect(await usuarios.findAdmins()).toHaveLength(1);
  });
});
