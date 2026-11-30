import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { Curso } from '../curso/curso.entity';
import { Usuario } from '../usuario/usuario.entity';
import { UsuarioService } from '../usuario/usuario.service';
import { Aluno } from './aluno.entity';
import { CreateAlunoDto, FiltroAlunoDto, UpdateAlunoDto } from './dto/create-aluno.dto';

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

  findAll(filtro: FiltroAlunoDto) {
    return this.repo.find({
      where: filtro.cursoId ? { curso: { id: filtro.cursoId } } : {},
      relations: { curso: true },
      order: { usuario: { nome: 'ASC' } },
    });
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
