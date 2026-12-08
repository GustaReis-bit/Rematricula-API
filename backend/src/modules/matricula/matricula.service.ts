import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { Aluno } from '../aluno/aluno.entity';
import { EmailService } from '../email/email.service';
import { enderecoDoSite } from '../email/html';
import { PeriodoService } from '../periodo/periodo.service';
import { PreRequisito } from '../prerequisito/prerequisito.entity';
import { Turma } from '../turma/turma.entity';
import { FiltroMatriculaDto } from './dto/matricula.dto';
import { emailDeResultado } from './email-resultado';
import { Matricula } from './matricula.entity';
import { SituacaoMatricula } from './situacao-matricula.enum';

@Injectable()
export class MatriculaService {
  constructor(
    @InjectRepository(Matricula) private readonly repo: Repository<Matricula>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly periodoService: PeriodoService,
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  private readonly logger = new Logger(MatriculaService.name);

  /**
   * Matricula o aluno na turma, validando todas as regras de rematrícula.
   * Roda em transação com lock na turma para que duas pessoas não ocupem a última vaga ao mesmo tempo.
   */
  async matricular(alunoId: number, turmaId: number) {
    const id = await this.dataSource.transaction(async (manager) => {
      const turma = await this.lockTurma(manager, turmaId);
      // Trava também o aluno: dois pedidos dele ao mesmo tempo (em turmas diferentes) passam um de cada vez,
      // e o segundo já enxerga o primeiro no limite de carga horária
      await manager
        .getRepository(Aluno)
        .createQueryBuilder('a')
        .setLock('pessimistic_write')
        .where('a.id = :alunoId', { alunoId })
        .getOne();
      const aluno = await manager.findOne(Aluno, { where: { id: alunoId }, relations: { curso: true } });
      if (!aluno) throw new NotFoundException('Aluno não encontrado');

      const disciplina = turma.disciplina;

      // 1. Turma do período atual, com a janela de rematrícula aberta
      const periodo = await this.periodoService.garantirRematriculaAberta(turma.periodoLetivo, manager);

      // 2. Disciplina do curso do aluno
      if (disciplina.curso.id !== aluno.curso.id) {
        throw new BadRequestException(`${disciplina.codigo} não pertence ao curso ${aluno.curso.sigla}`);
      }

      const historico = await manager.find(Matricula, {
        where: { aluno: { id: alunoId } },
        relations: { turma: { disciplina: true } },
      });
      const mesmaDisciplina = historico.filter((m) => m.turma.disciplina.id === disciplina.id);

      // 3. Já aprovado / já cursando / já passou por esta turma
      if (mesmaDisciplina.some((m) => m.situacao === SituacaoMatricula.APROVADO)) {
        throw new ConflictException(`Você já foi aprovado em ${disciplina.codigo}`);
      }
      if (mesmaDisciplina.some((m) => m.situacao === SituacaoMatricula.MATRICULADO)) {
        throw new ConflictException(`Você já está matriculado em uma turma de ${disciplina.codigo}`);
      }
      if (mesmaDisciplina.some((m) => m.turma.id === turma.id)) {
        throw new ConflictException('Você já possui registro nesta turma');
      }

      // 4. Pré-requisitos aprovados
      const prerequisitos = await manager.find(PreRequisito, {
        where: { disciplina: { id: disciplina.id } },
        relations: { requisito: true },
      });
      const aprovadas = new Set(
        historico.filter((m) => m.situacao === SituacaoMatricula.APROVADO).map((m) => m.turma.disciplina.id),
      );
      const pendentes = prerequisitos.filter((p) => !aprovadas.has(p.requisito.id));
      if (pendentes.length > 0) {
        const lista = pendentes.map((p) => `${p.requisito.codigo} - ${p.requisito.nome}`).join(', ');
        throw new BadRequestException(`Pré-requisitos não cumpridos para ${disciplina.codigo}: ${lista}`);
      }

      // 5. Vagas
      const ocupadas = await manager.count(Matricula, { where: { turma: { id: turma.id } } });
      if (ocupadas >= turma.vagas) {
        throw new ConflictException('Turma sem vagas disponíveis');
      }

      // 6. Choque de horário com outras turmas em curso no mesmo período
      const conflito = historico.find(
        (m) =>
          m.situacao === SituacaoMatricula.MATRICULADO &&
          m.turma.periodoLetivo === turma.periodoLetivo &&
          m.turma.diaSemana === turma.diaSemana &&
          m.turma.horaInicio < turma.horaFim &&
          turma.horaInicio < m.turma.horaFim,
      );
      if (conflito) {
        throw new ConflictException(
          `Choque de horário com ${conflito.turma.disciplina.codigo} ` +
            `(${conflito.turma.diaSemana} ${conflito.turma.horaInicio}-${conflito.turma.horaFim})`,
        );
      }

      // 7. Carga horária máxima do período
      if (periodo.cargaHorariaMaxima) {
        const cursando = historico
          .filter((m) => m.situacao === SituacaoMatricula.MATRICULADO && m.turma.periodoLetivo === turma.periodoLetivo)
          .reduce((soma, m) => soma + m.turma.disciplina.cargaHoraria, 0);
        if (cursando + disciplina.cargaHoraria > periodo.cargaHorariaMaxima) {
          throw new ConflictException(
            `Limite de carga horária do período: ${periodo.cargaHorariaMaxima}h. ` +
              `Você já tem ${cursando}h, e ${disciplina.codigo} soma ${disciplina.cargaHoraria}h.`,
          );
        }
      }

      const matricula = await manager.save(
        manager.create(Matricula, { aluno, turma, situacao: SituacaoMatricula.MATRICULADO }),
      );
      return matricula.id;
    });

    return this.findOne(id);
  }

  findDoAluno(alunoId: number) {
    return this.repo.find({
      where: { aluno: { id: alunoId } },
      relations: { turma: { disciplina: true } },
      order: { turma: { periodoLetivo: 'DESC' }, dataMatricula: 'DESC' },
    });
  }

  findAll(filtro: FiltroMatriculaDto) {
    const where: FindOptionsWhere<Matricula> = {};
    if (filtro.alunoId) where.aluno = { id: filtro.alunoId };
    if (filtro.situacao) where.situacao = filtro.situacao;
    // Só os filtros informados: o TypeORM 1.x recusa `undefined` no where
    if (filtro.turmaId || filtro.periodoLetivo) {
      where.turma = {
        ...(filtro.turmaId ? { id: filtro.turmaId } : {}),
        ...(filtro.periodoLetivo ? { periodoLetivo: filtro.periodoLetivo } : {}),
      };
    }
    return this.repo.find({
      where,
      relations: { aluno: { curso: true }, turma: { disciplina: true } },
      order: { dataMatricula: 'DESC' },
    });
  }

  async findOne(id: number) {
    const matricula = await this.repo.findOne({
      where: { id },
      relations: { aluno: true, turma: { disciplina: true } },
    });
    if (!matricula) throw new NotFoundException(`Matrícula ${id} não encontrada`);
    return matricula;
  }

  /** Admin lança o resultado (APROVADO / REPROVADO) ou reabre (MATRICULADO). */
  async atualizarSituacao(id: number, situacao: SituacaoMatricula) {
    const matricula = await this.findOne(id);
    const anterior = matricula.situacao;
    matricula.situacao = situacao;
    await this.repo.save(matricula);
    const atualizada = await this.findOne(id);

    // Avisa o aluno quando sai um resultado novo (e não ao reabrir, nem ao repetir o mesmo).
    // Sem await: o admin não espera o e-mail, e uma falha no envio não desfaz o lançamento.
    if (situacao !== anterior && situacao !== SituacaoMatricula.MATRICULADO) {
      void this.avisarResultado(atualizada);
    }
    return atualizada;
  }

  private async avisarResultado(matricula: Matricula) {
    try {
      await this.email.enviar(emailDeResultado(matricula, enderecoDoSite(this.config)));
    } catch (erro) {
      this.logger.warn(`Não foi possível avisar o resultado da matrícula ${matricula.id}: ${(erro as Error).message}`);
    }
  }

  /**
   * Aluno cancela a própria matrícula em curso, só durante a rematrícula;
   * admin pode cancelar qualquer matrícula em curso a qualquer momento.
   */
  async cancelar(id: number, user: AuthUser) {
    const matricula = await this.findOne(id);
    if (user.role === Role.ALUNO) {
      if (matricula.aluno.id !== user.alunoId) {
        throw new ForbiddenException('Você não pode cancelar a matrícula de outro aluno');
      }
      await this.periodoService.garantirRematriculaAberta(matricula.turma.periodoLetivo);
    }
    if (matricula.situacao !== SituacaoMatricula.MATRICULADO) {
      throw new BadRequestException(`Matrícula com situação ${matricula.situacao} não pode ser cancelada`);
    }
    await this.repo.delete(id);
  }

  /** Trava a linha da turma até o fim da transação (SELECT ... FOR UPDATE). */
  private async lockTurma(manager: EntityManager, turmaId: number) {
    const locked = await manager
      .getRepository(Turma)
      .createQueryBuilder('t')
      .setLock('pessimistic_write')
      .where('t.id = :turmaId', { turmaId })
      .getOne();
    if (!locked) throw new NotFoundException(`Turma ${turmaId} não encontrada`);

    return manager.findOneOrFail(Turma, {
      where: { id: turmaId },
      relations: { disciplina: { curso: true } },
    });
  }
}
