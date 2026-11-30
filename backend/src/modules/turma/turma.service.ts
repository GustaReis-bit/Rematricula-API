import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';
import { CreateTurmaDto, FiltroTurmaDto, UpdateTurmaDto } from './dto/create-turma.dto';
import { Turma } from './turma.entity';

@Injectable()
export class TurmaService {
  constructor(
    @InjectRepository(Turma) private readonly repo: Repository<Turma>,
    @InjectRepository(Disciplina) private readonly disciplinaRepo: Repository<Disciplina>,
  ) {}

  async create(dto: CreateTurmaDto) {
    this.validarHorario(dto.horaInicio, dto.horaFim);
    const disciplina = await this.findDisciplina(dto.disciplinaId);
    const { disciplinaId, ...dados } = dto;
    const turma = await this.repo.save(this.repo.create({ ...dados, disciplina }));
    return this.findOne(turma.id);
  }

  async findAll(filtro: FiltroTurmaDto) {
    const qb = this.baseQuery().orderBy('t.periodoLetivo', 'DESC').addOrderBy('d.codigo', 'ASC');
    if (filtro.periodoLetivo) qb.andWhere('t.periodoLetivo = :p', { p: filtro.periodoLetivo });
    if (filtro.disciplinaId) qb.andWhere('d.id = :d', { d: filtro.disciplinaId });
    if (filtro.cursoId) qb.andWhere('d.curso_id = :c', { c: filtro.cursoId });
    const turmas = await qb.getMany();
    return turmas.map((t) => this.calcularVagas(t));
  }

  async findOne(id: number) {
    const turma = await this.baseQuery().where('t.id = :id', { id }).getOne();
    if (!turma) throw new NotFoundException(`Turma ${id} não encontrada`);
    return this.calcularVagas(turma);
  }

  async update(id: number, dto: UpdateTurmaDto) {
    const turma = await this.findOne(id);
    const matriculados = turma.matriculados ?? 0;

    if (dto.disciplinaId && dto.disciplinaId !== turma.disciplina.id) {
      if (matriculados > 0) {
        throw new ConflictException('Não é possível trocar a disciplina de uma turma com alunos matriculados');
      }
      turma.disciplina = await this.findDisciplina(dto.disciplinaId);
    }
    if (dto.vagas !== undefined && dto.vagas < matriculados) {
      throw new BadRequestException(`A turma já tem ${matriculados} matriculado(s); vagas não pode ser menor`);
    }
    this.validarHorario(dto.horaInicio ?? turma.horaInicio, dto.horaFim ?? turma.horaFim);

    const { disciplinaId, ...dados } = dto;
    Object.assign(turma, dados);
    delete turma.matriculados;
    delete turma.vagasDisponiveis;
    await this.repo.save(turma);
    return this.findOne(id);
  }

  async remove(id: number) {
    const turma = await this.findOne(id);
    if ((turma.matriculados ?? 0) > 0) {
      throw new ConflictException(`Turma possui ${turma.matriculados} matrícula(s); não pode ser removida`);
    }
    await this.repo.delete(id);
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('t')
      .innerJoinAndSelect('t.disciplina', 'd')
      .loadRelationCountAndMap('t.matriculados', 't.matriculas');
  }

  private calcularVagas(turma: Turma) {
    turma.vagasDisponiveis = Math.max(turma.vagas - (turma.matriculados ?? 0), 0);
    return turma;
  }

  private validarHorario(inicio: string, fim: string) {
    if (inicio >= fim) throw new BadRequestException('horaFim deve ser posterior a horaInicio');
  }

  private async findDisciplina(id: number) {
    const disciplina = await this.disciplinaRepo.findOneBy({ id });
    if (!disciplina) throw new NotFoundException(`Disciplina ${id} não encontrada`);
    return disciplina;
  }
}
