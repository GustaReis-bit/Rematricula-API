import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Curso } from '../curso/curso.entity';
import { Turma } from '../turma/turma.entity';
import { Disciplina } from './disciplina.entity';
import { CreateDisciplinaDto, FiltroDisciplinaDto, UpdateDisciplinaDto } from './dto/create-disciplina.dto';

@Injectable()
export class DisciplinaService {
  constructor(
    @InjectRepository(Disciplina) private readonly repo: Repository<Disciplina>,
    @InjectRepository(Curso) private readonly cursoRepo: Repository<Curso>,
  ) {}

  async create(dto: CreateDisciplinaDto) {
    await this.ensureCodigoLivre(dto.codigo);
    const curso = await this.findCurso(dto.cursoId);
    const disciplina = this.repo.create({
      codigo: dto.codigo,
      nome: dto.nome,
      cargaHoraria: dto.cargaHoraria,
      curso,
    });
    return this.repo.save(disciplina);
  }

  findAll(filtro: FiltroDisciplinaDto) {
    return this.repo.find({
      where: filtro.cursoId ? { curso: { id: filtro.cursoId } } : {},
      relations: { curso: true },
      order: { codigo: 'ASC' },
    });
  }

  async findOne(id: number) {
    const disciplina = await this.repo.findOne({
      where: { id },
      relations: { curso: true, prerequisitos: { requisito: true } },
    });
    if (!disciplina) throw new NotFoundException(`Disciplina ${id} não encontrada`);
    return disciplina;
  }

  async update(id: number, dto: UpdateDisciplinaDto) {
    const disciplina = await this.findOne(id);
    if (dto.codigo && dto.codigo !== disciplina.codigo) await this.ensureCodigoLivre(dto.codigo);
    if (dto.cursoId) disciplina.curso = await this.findCurso(dto.cursoId);
    if (dto.codigo) disciplina.codigo = dto.codigo;
    if (dto.nome) disciplina.nome = dto.nome;
    if (dto.cargaHoraria) disciplina.cargaHoraria = dto.cargaHoraria;
    await this.repo.save(disciplina);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    const turmas = await this.repo.manager.count(Turma, { where: { disciplina: { id } } });
    if (turmas > 0) {
      throw new ConflictException(`Disciplina possui ${turmas} turma(s); remova-as antes`);
    }
    // Pré-requisitos ligados a ela são removidos em cascata (ON DELETE CASCADE)
    await this.repo.delete(id);
  }

  private async findCurso(cursoId: number) {
    const curso = await this.cursoRepo.findOneBy({ id: cursoId });
    if (!curso) throw new NotFoundException(`Curso ${cursoId} não encontrado`);
    return curso;
  }

  private async ensureCodigoLivre(codigo: string) {
    if (await this.repo.exists({ where: { codigo } })) {
      throw new ConflictException(`Já existe uma disciplina com o código ${codigo}`);
    }
  }
}
