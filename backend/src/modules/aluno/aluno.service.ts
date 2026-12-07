import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { escaparLike, PaginaDto } from '../../common/dto/paginacao.dto';
import { Role } from '../../common/enums/role.enum';
import { Curso } from '../curso/curso.entity';
import { Usuario } from '../usuario/usuario.entity';
import { UsuarioService } from '../usuario/usuario.service';
import { Aluno } from './aluno.entity';
import { CreateAlunoDto, FiltroAlunoDto, UpdateAlunoDto } from './dto/create-aluno.dto';

const COM_ACENTO = 'áàâãäéèêëíìîïóòôõöúùûüç';
const SEM_ACENTO = 'aaaaaeeeeiiiiooooouuuuc';

@Injectable()
export class AlunoService {
  constructor(
    @InjectRepository(Aluno) private readonly repo: Repository<Aluno>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly usuarioService: UsuarioService,
  ) {}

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
