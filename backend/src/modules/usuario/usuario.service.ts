import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { EntityManager, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { Usuario } from './usuario.entity';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsuarioService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsuarioService.name);

  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    private readonly config: ConfigService,
  ) {}

  /** Cria o primeiro admin a partir do .env, caso ainda não exista nenhum. */
  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const senha = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !senha) return;

    const existeAdmin = await this.repo.exists({ where: { role: Role.ADMIN } });
    if (existeAdmin) return;

    await this.create({ nome: 'Administrador', email, senha, role: Role.ADMIN });
    this.logger.log(`Admin inicial criado: ${email}`);
  }

  /** Cria um usuário com senha em hash. Aceita um EntityManager para rodar dentro de transação. */
  async create(
    data: { nome: string; email: string; senha: string; role: Role },
    manager: EntityManager = this.repo.manager,
  ): Promise<Usuario> {
    const email = data.email.trim().toLowerCase();
    const repo = manager.getRepository(Usuario);

    if (await repo.exists({ where: { email } })) {
      throw new ConflictException('Já existe um usuário com este e-mail');
    }

    const usuario = repo.create({
      nome: data.nome.trim(),
      email,
      senha: await bcrypt.hash(data.senha, BCRYPT_ROUNDS),
      role: data.role,
    });
    return repo.save(usuario);
  }

  /** Busca o usuário incluindo o hash da senha (só para login). */
  findByEmailWithPassword(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.senha')
      .where('u.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  /** Usuário pelo e-mail, com o prazo do link de redefinição de senha em aberto (se houver). */
  findParaRedefinicao(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.tokenRedefinicaoExpiraEm')
      .where('u.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async salvarTokenRedefinicao(id: number, hash: string, expiraEm: Date) {
    await this.repo.update(id, { tokenRedefinicao: hash, tokenRedefinicaoExpiraEm: expiraEm });
  }

  /**
   * Gasta o link: apaga o token e devolve o id do dono, numa única instrução.
   * Dois pedidos com o mesmo link ao mesmo tempo: só um encontra o token.
   */
  async consumirTokenRedefinicao(hash: string): Promise<number | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(Usuario)
      .set({ tokenRedefinicao: null, tokenRedefinicaoExpiraEm: null })
      .where('token_redefinicao = :hash AND token_redefinicao_expira_em > now()', { hash })
      .returning('id')
      .execute();
    return (resultado.raw as { id: number }[])[0]?.id ?? null;
  }

  findById(id: number) {
    return this.repo.findOneBy({ id });
  }

  findAdmins() {
    return this.repo.find({ where: { role: Role.ADMIN }, order: { nome: 'ASC' } });
  }

  async update(
    id: number,
    data: { nome?: string; email?: string; senha?: string },
    manager: EntityManager = this.repo.manager,
  ) {
    const repo = manager.getRepository(Usuario);
    const usuario = await repo.findOneBy({ id });
    if (!usuario) throw new NotFoundException('Usuário não encontrado');

    if (data.email) {
      const email = data.email.trim().toLowerCase();
      const outro = await repo.findOneBy({ email });
      if (outro && outro.id !== id) throw new ConflictException('Já existe um usuário com este e-mail');
      usuario.email = email;
    }
    if (data.nome) usuario.nome = data.nome.trim();
    if (data.senha) {
      usuario.senha = await bcrypt.hash(data.senha, BCRYPT_ROUNDS);
      usuario.versaoSessao += 1; // encerra as sessões abertas com a senha antiga
      // Um link de "esqueci minha senha" pedido antes da troca deixa de valer
      usuario.tokenRedefinicao = null;
      usuario.tokenRedefinicaoExpiraEm = null;
    }

    return repo.save(usuario);
  }

  /**
   * Remove um admin. A própria conta não pode ser removida (evita se trancar fora do painel).
   * As linhas dos admins ficam travadas na transação: se dois admins removerem um ao outro
   * ao mesmo tempo, o segundo pedido vê que só resta um e é recusado.
   */
  async removerAdmin(id: number, solicitanteId: number) {
    if (id === solicitanteId) throw new BadRequestException('Você não pode excluir a sua própria conta');

    await this.repo.manager.transaction(async (manager) => {
      const admins = await manager
        .getRepository(Usuario)
        .createQueryBuilder('u')
        .where('u.role = :role', { role: Role.ADMIN })
        .setLock('pessimistic_write')
        .getMany();
      if (!admins.some((a) => a.id === id)) throw new NotFoundException('Administrador não encontrado');
      if (admins.length <= 1) throw new ConflictException('Não é possível excluir o último administrador');
      await manager.delete(Usuario, { id });
    });
  }

  /** Confere a senha de um usuário pelo id (usado na troca da própria senha). */
  async senhaConfere(id: number, senha: string) {
    const usuario = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.senha')
      .where('u.id = :id', { id })
      .getOne();
    if (!usuario) throw new NotFoundException('Usuário não encontrado');
    return this.comparePassword(senha, usuario.senha);
  }

  comparePassword(senha: string, hash: string) {
    return bcrypt.compare(senha, hash);
  }
}
