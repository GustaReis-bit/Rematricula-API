import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { escaparLike, PaginaDto } from '../../common/dto/paginacao.dto';
import { Auditoria } from './auditoria.entity';
import { FiltroAuditoriaDto } from './dto/filtro-auditoria.dto';

export type NovoRegistro = Omit<Auditoria, 'id' | 'criadoEm'>;

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger('Auditoria');

  constructor(@InjectRepository(Auditoria) private readonly repo: Repository<Auditoria>) {}

  /** Grava o registro. Nunca lança erro: a ação já aconteceu, e falhar aqui não pode desfazê-la. */
  async registrar(registro: NovoRegistro) {
    try {
      await this.repo.save(this.repo.create(registro));
    } catch (erro) {
      this.logger.warn(`Não foi possível registrar ${registro.metodo} ${registro.caminho}: ${(erro as Error).message}`);
    }
  }

  async listar(filtro: FiltroAuditoriaDto) {
    const consulta = this.repo.createQueryBuilder('a').orderBy('a.criado_em', 'DESC').addOrderBy('a.id', 'DESC');
    if (filtro.busca) {
      consulta.andWhere("(a.usuario_nome ILIKE :busca ESCAPE '\\' OR a.usuario_email ILIKE :busca ESCAPE '\\')", {
        busca: `%${escaparLike(filtro.busca)}%`,
      });
    }
    if (filtro.area) consulta.andWhere('a.rota LIKE :area', { area: `/${filtro.area}%` });
    const [itens, total] = await consulta
      .skip((filtro.pagina - 1) * filtro.porPagina)
      .take(filtro.porPagina)
      .getManyAndCount();
    return new PaginaDto(itens, total, filtro);
  }
}
