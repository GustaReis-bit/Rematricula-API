import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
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
import { ListaEspera } from './lista-espera.entity';
import { emailDeResultado, emailDeVagaNaEspera } from './email-resultado';
import { Matricula } from './matricula.entity';
import { SituacaoMatricula } from './situacao-matricula.enum';

export interface PosicaoNaEspera {
  id: number;
  turma: Turma;
  criadoEm: Date;
  posicao: number;
}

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
      const matricula = await this.inscrever(manager, alunoId, turma);
      return matricula.id;
    });
    return this.findOne(id);
  }

  /**
   * Aplica todas as regras e grava a matrícula. Precisa rodar numa transação que já travou a turma.
   * Usada pela matrícula feita pelo aluno e pela promoção automática da lista de espera.
   */
  private async inscrever(manager: EntityManager, alunoId: number, turma: Turma) {
    const aluno = await this.validar(manager, alunoId, turma);
    // 5. Vagas (a turma está travada: ninguém ocupa a última vaga ao mesmo tempo)
    if (await this.turmaLotada(manager, turma)) throw new ConflictException('Turma sem vagas disponíveis');

    const matricula = await manager.save(
      manager.create(Matricula, { aluno, turma, situacao: SituacaoMatricula.MATRICULADO }),
    );
    // Conseguiu a disciplina: sai das filas de espera das turmas dela
    await manager
      .createQueryBuilder()
      .delete()
      .from(ListaEspera)
      .where('aluno_id = :alunoId', { alunoId })
      .andWhere('turma_id IN (SELECT id FROM turmas WHERE disciplina_id = :disciplinaId)', {
        disciplinaId: turma.disciplina.id,
      })
      .execute();
    return matricula;
  }

  private async turmaLotada(manager: EntityManager, turma: Turma) {
    return (await manager.count(Matricula, { where: { turma: { id: turma.id } } })) >= turma.vagas;
  }

  /**
   * Regras da matrícula, menos as vagas: valem também para entrar na lista de espera.
   * Trava o aluno: dois pedidos dele ao mesmo tempo (em turmas diferentes) passam um de cada vez,
   * e o segundo já enxerga o primeiro no limite de carga horária.
   */
  private async validar(manager: EntityManager, alunoId: number, turma: Turma) {
    await manager
      .getRepository(Aluno)
      .createQueryBuilder('a')
      .setLock('pessimistic_write')
      .where('a.id = :alunoId', { alunoId })
      .getOne();
    const aluno = await manager.findOne(Aluno, { where: { id: alunoId }, relations: { curso: true, usuario: true } });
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
    return aluno;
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
    // A vaga que abriu vai para o primeiro da lista de espera, na mesma transação
    const promovidas = await this.dataSource.transaction(async (manager) => {
      const turma = await this.lockTurma(manager, matricula.turma.id);
      await manager.delete(Matricula, id);
      return this.promover(manager, turma);
    });
    this.avisarPromovidas(promovidas);
  }

  // ---------- Lista de espera ----------

  /** Aluno entra na fila de uma turma lotada. Precisa cumprir todas as outras regras da matrícula. */
  async entrarNaEspera(alunoId: number, turmaId: number) {
    await this.dataSource.transaction(async (manager) => {
      const turma = await this.lockTurma(manager, turmaId);
      await this.validar(manager, alunoId, turma);
      if (!(await this.turmaLotada(manager, turma))) {
        throw new ConflictException('Esta turma ainda tem vagas: faça a matrícula');
      }
      const jaEsta = await manager.exists(ListaEspera, { where: { aluno: { id: alunoId }, turma: { id: turmaId } } });
      if (jaEsta) throw new ConflictException('Você já está na lista de espera desta turma');
      await manager.save(manager.create(ListaEspera, { aluno: { id: alunoId }, turma: { id: turmaId } }));
    });
    return (await this.minhasEsperas(alunoId)).find((e) => e.turma.id === turmaId)!;
  }

  async sairDaEspera(alunoId: number, turmaId: number) {
    const { affected } = await this.dataSource
      .getRepository(ListaEspera)
      .delete({ aluno: { id: alunoId }, turma: { id: turmaId } });
    if (!affected) throw new NotFoundException('Você não está na lista de espera desta turma');
  }

  /** Filas em que o aluno está, com a posição dele em cada uma (1 = o próximo a ganhar a vaga). */
  async minhasEsperas(alunoId: number): Promise<PosicaoNaEspera[]> {
    const minhas = await this.dataSource.getRepository(ListaEspera).find({
      where: { aluno: { id: alunoId } },
      relations: { turma: { disciplina: true } },
      order: { criadoEm: 'ASC' },
    });
    return Promise.all(
      minhas.map(async (e) => ({
        id: e.id,
        turma: e.turma,
        criadoEm: e.criadoEm,
        posicao: await this.posicao(e),
      })),
    );
  }

  /** Fila de uma turma, na ordem em que as vagas serão oferecidas (admin). */
  async filaDaTurma(turmaId: number) {
    const fila = await this.dataSource.getRepository(ListaEspera).find({
      where: { turma: { id: turmaId } },
      relations: { aluno: { usuario: true, curso: true } },
      order: { criadoEm: 'ASC', id: 'ASC' },
    });
    return fila.map((e, i) => ({ id: e.id, aluno: e.aluno, criadoEm: e.criadoEm, posicao: i + 1 }));
  }

  /** Quando a turma ganha vagas (ex.: o admin aumentou o número), oferece-as à fila. */
  async promoverDaEspera(turmaId: number) {
    const promovidas = await this.dataSource.transaction(async (manager) =>
      this.promover(manager, await this.lockTurma(manager, turmaId)),
    );
    this.avisarPromovidas(promovidas);
    return promovidas.length;
  }

  /**
   * Quantos estão à frente na fila, contando a própria entrada. A comparação fica no SQL:
   * o banco guarda microssegundos, e uma data do JavaScript só tem milissegundos.
   */
  private posicao(e: ListaEspera) {
    return this.dataSource
      .getRepository(ListaEspera)
      .createQueryBuilder('l')
      .where('l.turma_id = :turmaId', { turmaId: e.turma.id })
      .andWhere('(l.criado_em, l.id) <= (SELECT criado_em, id FROM lista_espera WHERE id = :id)', { id: e.id })
      .getCount();
  }

  /**
   * Matricula, em ordem, quem está na fila enquanto houver vaga. Quem não pode mais cursar a turma
   * (ex.: agora tem choque de horário ou passaria do limite) continua na fila, e a vaga vai para o próximo.
   * Precisa rodar numa transação que já travou a turma.
   */
  private async promover(manager: EntityManager, turma: Turma): Promise<Matricula[]> {
    const fila = await manager.find(ListaEspera, {
      where: { turma: { id: turma.id } },
      relations: { aluno: true },
      order: { criadoEm: 'ASC', id: 'ASC' },
    });
    const promovidas: Matricula[] = [];
    for (const espera of fila) {
      if (await this.turmaLotada(manager, turma)) break;
      try {
        // As regras só lançam erros de negócio antes de gravar: a transação continua válida
        promovidas.push(await this.inscrever(manager, espera.aluno.id, turma));
      } catch (erro) {
        if (!(erro instanceof HttpException)) throw erro;
      }
    }
    return promovidas;
  }

  /** E-mail para quem saiu da fila com uma vaga. Depois do commit, sem atrasar a resposta. */
  private avisarPromovidas(promovidas: Matricula[]) {
    for (const { id } of promovidas) {
      void this.findOne(id)
        .then((m) => this.email.enviar(emailDeVagaNaEspera(m, enderecoDoSite(this.config))))
        .catch((erro: Error) => this.logger.warn(`Não foi possível avisar a vaga da matrícula ${id}: ${erro.message}`));
    }
  }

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
