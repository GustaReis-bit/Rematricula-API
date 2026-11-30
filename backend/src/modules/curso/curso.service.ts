import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Aluno } from '../aluno/aluno.entity';
import { Disciplina } from '../disciplina/disciplina.entity';
import { Curso } from './curso.entity';
import { CreateCursoDto, UpdateCursoDto } from './dto/create-curso.dto';

@Injectable()
export class CursoService {
  constructor(@InjectRepository(Curso) private readonly repo: Repository<Curso>) {}

  async create(dto: CreateCursoDto) {
    await this.ensureSiglaLivre(dto.sigla);
    return this.repo.save(this.repo.create(dto));
  }

  findAll() {
    return this.repo.find({ order: { nome: 'ASC' } });
  }

  async findOne(id: number) {
    const curso = await this.repo.findOne({
      where: { id },
      relations: { disciplinas: true },
      order: { disciplinas: { codigo: 'ASC' } },
    });
    if (!curso) throw new NotFoundException(`Curso ${id} não encontrado`);
    return curso;
  }

  async update(id: number, dto: UpdateCursoDto) {
    const curso = await this.findOne(id);
    if (dto.sigla && dto.sigla !== curso.sigla) await this.ensureSiglaLivre(dto.sigla);
    await this.repo.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    const manager = this.repo.manager;
    const [disciplinas, alunos] = await Promise.all([
      manager.count(Disciplina, { where: { curso: { id } } }),
      manager.count(Aluno, { where: { curso: { id } } }),
    ]);
    if (disciplinas > 0 || alunos > 0) {
      throw new ConflictException(
        `Curso possui ${disciplinas} disciplina(s) e ${alunos} aluno(s) vinculados; remova-os antes`,
      );
    }
    await this.repo.delete(id);
  }

  private async ensureSiglaLivre(sigla: string) {
    if (await this.repo.exists({ where: { sigla } })) {
      throw new ConflictException(`Já existe um curso com a sigla ${sigla}`);
    }
  }
}
