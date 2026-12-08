import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { isEmail } from 'class-validator';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { escaparLike, PaginaDto } from '../../common/dto/paginacao.dto';
import { Role } from '../../common/enums/role.enum';
import { AuthService } from '../auth/auth.service';
import { Curso } from '../curso/curso.entity';
import { Usuario } from '../usuario/usuario.entity';
import { UsuarioService } from '../usuario/usuario.service';
import { Aluno } from './aluno.entity';
import { CreateAlunoDto, FiltroAlunoDto, UpdateAlunoDto } from './dto/create-aluno.dto';
import { ErroDeLinhaDto, ImportarAlunosDto, ResultadoImportacaoDto } from './dto/importar-alunos.dto';

const COM_ACENTO = 'áàâãäéèêëíìîïóòôõöúùûüç';
const SEM_ACENTO = 'aaaaaeeeeiiiiooooouuuuc';

@Injectable()
export class AlunoService {
  constructor(
    @InjectRepository(Aluno) private readonly repo: Repository<Aluno>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly usuarioService: UsuarioService,
    private readonly authService: AuthService,
  ) {}

  /**
   * Cadastra vários alunos de uma planilha: tudo ou nada. Se alguma linha tiver erro, nada é gravado
   * e a resposta (400) lista os erros com o número da linha (a linha 1 é o cabeçalho).
   *
   * Ninguém recebe uma senha conhecida: todos ficam com o hash de um segredo aleatório que é descartado.
   * O aluno cria a senha pelo convite por e-mail ou por "Esqueci minha senha". Um hash só para todos
   * evita rodar o bcrypt mil vezes, e não enfraquece nada, porque ninguém conhece o segredo.
   */
  async importar(dto: ImportarAlunosDto): Promise<ResultadoImportacaoDto> {
    const linhas = dto.alunos.map((l) => ({ ...l, email: l.email.toLowerCase() }));
    const cursos = await this.dataSource.getRepository(Curso).find();
    const cursoPorSigla = new Map(cursos.map((c) => [c.sigla.toUpperCase(), c]));
    const usuariosExistentes = await this.dataSource
      .getRepository(Usuario)
      .find({ select: { email: true }, where: { email: In(linhas.map((l) => l.email)) } });
    const emailsNoBanco = new Set(usuariosExistentes.map((u) => u.email));
    const alunosExistentes = await this.repo.find({ select: { ra: true }, where: { ra: In(linhas.map((l) => l.ra)) } });
    const rasNoBanco = new Set(alunosExistentes.map((a) => a.ra));

    const erros: ErroDeLinhaDto[] = [];
    const vistos = { email: new Map<string, number>(), ra: new Map<string, number>() };
    linhas.forEach((l, i) => {
      const linha = i + 2;
      const erro = (mensagem: string) => erros.push({ linha, mensagem });
      if (!l.nome) erro('Nome em branco');
      else if (l.nome.length > 120) erro('Nome com mais de 120 caracteres');
      if (!isEmail(l.email)) erro(l.email ? `E-mail inválido: ${l.email}` : 'E-mail em branco');
      else if (l.email.length > 160) erro('E-mail com mais de 160 caracteres');
      else if (emailsNoBanco.has(l.email)) erro(`Já existe um usuário com o e-mail ${l.email}`);
      else if (vistos.email.has(l.email)) erro(`E-mail ${l.email} repetido (já está na linha ${vistos.email.get(l.email)})`);
      if (!l.ra) erro('RA em branco');
      else if (l.ra.length > 20) erro('RA com mais de 20 caracteres');
      else if (rasNoBanco.has(l.ra)) erro(`Já existe um aluno com o RA ${l.ra}`);
      else if (vistos.ra.has(l.ra)) erro(`RA ${l.ra} repetido (já está na linha ${vistos.ra.get(l.ra)})`);
      if (!cursoPorSigla.has(l.curso.toUpperCase())) {
        erro(l.curso ? `Curso ${l.curso} não cadastrado (use a sigla, ex.: ${cursos[0]?.sigla ?? 'ES'})` : 'Curso em branco');
      }
      vistos.email.set(l.email, vistos.email.get(l.email) ?? linha);
      vistos.ra.set(l.ra, vistos.ra.get(l.ra) ?? linha);
    });
    if (erros.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: `A planilha tem ${erros.length} erro${erros.length === 1 ? '' : 's'}. Nenhum aluno foi importado.`,
        erros,
        error: 'Bad Request',
      });
    }

    const senha = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
    const usuarios = await this.dataSource.transaction(async (manager) => {
      const criados = await manager.save(
        Usuario,
        linhas.map((l) => manager.create(Usuario, { nome: l.nome, email: l.email, senha, role: Role.ALUNO })),
        { chunk: 200 },
      );
      await manager.save(
        Aluno,
        linhas.map((l, i) =>
          manager.create(Aluno, { ra: l.ra, usuario: criados[i], curso: cursoPorSigla.get(l.curso.toUpperCase()) }),
        ),
        { chunk: 200 },
      );
      return criados;
    });

    if (dto.enviarConvite) void this.authService.enviarConvites(usuarios);
    return { importados: usuarios.length, convites: dto.enviarConvite ? usuarios.length : 0 };
  }

  /** Cria usuário (login) + aluno na mesma transação: ou cria os dois, ou nenhum. */
  async create(dto: CreateAlunoDto) {
    const id = await this.dataSource.transaction(async (manager) => {
      await this.ensureRaLivre(dto.ra, manager);
      const curso = await this.findCurso(dto.cursoId, manager);
      const usuario = await this.usuarioService.create(
        { nome: dto.nome, email: dto.email, senha: dto.senha, role: Role.ALUNO },
        manager,
      );
      const aluno = await manager.save(manager.create(Aluno, { ra: dto.ra, usuario, curso }));
      return aluno.id;
    });
    return this.findOne(id);
  }

  /** Lista paginada, em ordem de nome. A busca procura no nome, no e-mail e no RA. */
  async findAll(filtro: FiltroAlunoDto) {
    // Sem maiúsculas e sem acentos: "joao" encontra "João", e "Álvaro" vem antes de "Ana"
    const semAcento = (expr: string) => `translate(lower(${expr}), '${COM_ACENTO}', '${SEM_ACENTO}')`;
    const qb = this.repo
      .createQueryBuilder('a')
      .innerJoinAndSelect('a.usuario', 'u')
      .innerJoinAndSelect('a.curso', 'c')
      .orderBy(semAcento('u.nome'), 'ASC')
      .addOrderBy('a.id', 'ASC') // desempate: a mesma pessoa não aparece em duas páginas
      // offset/limit direto no SQL: os joins são um-para-um, então cada linha é um aluno
      .offset((filtro.pagina - 1) * filtro.porPagina)
      .limit(filtro.porPagina);

    if (filtro.cursoId) qb.andWhere('c.id = :cursoId', { cursoId: filtro.cursoId });
    if (filtro.busca) {
      qb.andWhere(
        `(${semAcento('u.nome')} LIKE ${semAcento(':termo')} OR lower(u.email) LIKE lower(:termo) OR lower(a.ra) LIKE lower(:termo))`,
        { termo: `%${escaparLike(filtro.busca)}%` },
      );
    }

    const [itens, total] = await qb.getManyAndCount();
    return new PaginaDto(itens, total, filtro);
  }

  async findOne(id: number) {
    const aluno = await this.repo.findOne({ where: { id }, relations: { curso: true } });
    if (!aluno) throw new NotFoundException(`Aluno ${id} não encontrado`);
    return aluno;
  }

  async update(id: number, dto: UpdateAlunoDto) {
    const aluno = await this.findOne(id);
    await this.dataSource.transaction(async (manager) => {
      if (dto.nome || dto.email || dto.senha) {
        await this.usuarioService.update(
          aluno.usuario.id,
          { nome: dto.nome, email: dto.email, senha: dto.senha },
          manager,
        );
      }
      if (dto.ra && dto.ra !== aluno.ra) {
        await this.ensureRaLivre(dto.ra, manager);
        aluno.ra = dto.ra;
      }
      if (dto.cursoId) aluno.curso = await this.findCurso(dto.cursoId, manager);
      await manager.save(Aluno, { id: aluno.id, ra: aluno.ra, curso: aluno.curso });
    });
    return this.findOne(id);
  }

  /** Remove o usuário; o aluno e suas matrículas saem em cascata (ON DELETE CASCADE). */
  async remove(id: number) {
    const aluno = await this.findOne(id);
    await this.dataSource.getRepository(Usuario).delete(aluno.usuario.id);
  }

  private async ensureRaLivre(ra: string, manager: EntityManager) {
    if (await manager.exists(Aluno, { where: { ra } })) {
      throw new ConflictException(`Já existe um aluno com o RA ${ra}`);
    }
  }

  private async findCurso(id: number, manager: EntityManager) {
    const curso = await manager.findOneBy(Curso, { id });
    if (!curso) throw new NotFoundException(`Curso ${id} não encontrado`);
    return curso;
  }
}
