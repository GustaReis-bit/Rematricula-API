import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Turma } from '../turma/turma.entity';
import { CreatePeriodoDto, PeriodoAtualDto, UpdatePeriodoDto } from './dto/periodo.dto';
import { PeriodoLetivo } from './periodo-letivo.entity';

const formatarData = (d: Date) =>
  d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

@Injectable()
export class PeriodoService {
  constructor(@InjectRepository(PeriodoLetivo) private readonly repo: Repository<PeriodoLetivo>) {}

  async create(dto: CreatePeriodoDto) {
    if (await this.repo.exists({ where: { codigo: dto.codigo } })) {
      throw new ConflictException(`O período ${dto.codigo} já está cadastrado`);
    }
    const inicio = new Date(dto.inicioRematricula);
    const fim = new Date(dto.fimRematricula);
    this.validarJanela(inicio, fim);

    await this.repo.manager.transaction(async (manager) => {
      if (dto.atual) await this.desmarcarAtual(manager);
      await manager.save(
        manager.create(PeriodoLetivo, {
          codigo: dto.codigo,
          inicioRematricula: inicio,
          fimRematricula: fim,
          cargaHorariaMaxima: dto.cargaHorariaMaxima ?? null,
          atual: dto.atual ?? false,
        }),
      );
    });
    return this.findOne(dto.codigo);
  }

  async findAll() {
    const periodos = await this.repo.find({ order: { codigo: 'DESC' } });
    return periodos.map((p) => this.comStatus(p));
  }

  async findOne(codigo: string) {
    const periodo = await this.repo.findOneBy({ codigo });
    if (!periodo) throw new NotFoundException(`Período ${codigo} não encontrado`);
    return this.comStatus(periodo);
  }

  async update(codigo: string, dto: UpdatePeriodoDto) {
    const periodo = await this.findOne(codigo);
    const inicio = dto.inicioRematricula ? new Date(dto.inicioRematricula) : periodo.inicioRematricula;
    const fim = dto.fimRematricula ? new Date(dto.fimRematricula) : periodo.fimRematricula;
    this.validarJanela(inicio, fim);

    await this.repo.manager.transaction(async (manager) => {
      if (dto.atual) await this.desmarcarAtual(manager);
      await manager.update(PeriodoLetivo, codigo, {
        inicioRematricula: inicio,
        fimRematricula: fim,
        ...(dto.cargaHorariaMaxima !== undefined ? { cargaHorariaMaxima: dto.cargaHorariaMaxima } : {}),
        ...(dto.atual !== undefined ? { atual: dto.atual } : {}),
      });
    });
    return this.findOne(codigo);
  }

  async remove(codigo: string) {
    await this.findOne(codigo);
    const turmas = await this.repo.manager.count(Turma, { where: { periodoLetivo: codigo } });
    if (turmas > 0) throw new ConflictException(`Há ${turmas} turma(s) em ${codigo}; remova-as antes`);
    await this.repo.delete(codigo);
  }

  async atual(manager: EntityManager = this.repo.manager): Promise<PeriodoAtualDto> {
    const periodo = await manager.findOneBy(PeriodoLetivo, { atual: true });
    if (!periodo) return { periodo: null, rematriculaAberta: false };
    const comStatus = this.comStatus(periodo);
    return { periodo: comStatus, rematriculaAberta: comStatus.rematriculaAberta ?? false };
  }

  /**
   * Lança 400 com o motivo se não for possível matricular/cancelar em turmas de `codigoTurma` agora.
   * Usado pelo MatriculaService.
   */
  async garantirRematriculaAberta(codigoTurma: string, manager?: EntityManager) {
    const { periodo, rematriculaAberta } = await this.atual(manager);
    if (!periodo) {
      throw new BadRequestException('Nenhum período de rematrícula foi aberto pela secretaria');
    }
    if (codigoTurma !== periodo.codigo) {
      throw new BadRequestException(
        `A rematrícula é do período ${periodo.codigo}; esta turma é de ${codigoTurma}`,
      );
    }
    if (!rematriculaAberta) {
      throw new BadRequestException(
        periodo.situacaoJanela === 'AGUARDANDO'
          ? `A rematrícula de ${periodo.codigo} abre em ${formatarData(periodo.inicioRematricula)}`
          : `A rematrícula de ${periodo.codigo} foi encerrada em ${formatarData(periodo.fimRematricula)}`,
      );
    }
    return periodo;
  }

  private comStatus(periodo: PeriodoLetivo): PeriodoLetivo {
    const agora = new Date();
    periodo.situacaoJanela =
      agora < periodo.inicioRematricula ? 'AGUARDANDO' : agora > periodo.fimRematricula ? 'ENCERRADA' : 'ABERTA';
    periodo.rematriculaAberta = periodo.atual && periodo.situacaoJanela === 'ABERTA';
    return periodo;
  }

  private validarJanela(inicio: Date, fim: Date) {
    if (fim <= inicio) throw new BadRequestException('fimRematricula deve ser posterior a inicioRematricula');
  }

  private desmarcarAtual(manager: EntityManager) {
    return manager.update(PeriodoLetivo, { atual: true }, { atual: false });
  }
}
