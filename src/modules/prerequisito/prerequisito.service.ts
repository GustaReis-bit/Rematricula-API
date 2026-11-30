import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';
import { CreatePreRequisitoDto, FiltroPreRequisitoDto } from './dto/create-prerequisito.dto';
import { PreRequisito } from './prerequisito.entity';

@Injectable()
export class PreRequisitoService {
  constructor(
    @InjectRepository(PreRequisito) private readonly repo: Repository<PreRequisito>,
    @InjectRepository(Disciplina) private readonly disciplinaRepo: Repository<Disciplina>,
  ) {}

  async create({ disciplinaId, requisitoId }: CreatePreRequisitoDto) {
    if (disciplinaId === requisitoId) {
      throw new BadRequestException('Uma disciplina não pode ser pré-requisito dela mesma');
    }

    const [disciplina, requisito] = await Promise.all([
      this.disciplinaRepo.findOneBy({ id: disciplinaId }),
      this.disciplinaRepo.findOneBy({ id: requisitoId }),
    ]);
    if (!disciplina) throw new NotFoundException(`Disciplina ${disciplinaId} não encontrada`);
    if (!requisito) throw new NotFoundException(`Disciplina ${requisitoId} não encontrada`);

    const jaExiste = await this.repo.exists({
      where: { disciplina: { id: disciplinaId }, requisito: { id: requisitoId } },
    });
    if (jaExiste) {
      throw new ConflictException(`${requisito.codigo} já é pré-requisito de ${disciplina.codigo}`);
    }

    if (await this.criariaCiclo(disciplinaId, requisitoId)) {
      throw new BadRequestException(
        `Pré-requisito circular: ${requisito.codigo} já depende (direta ou indiretamente) de ${disciplina.codigo}`,
      );
    }

    return this.repo.save(this.repo.create({ disciplina, requisito }));
  }

  findAll(filtro: FiltroPreRequisitoDto) {
    return this.repo.find({
      where: filtro.disciplinaId ? { disciplina: { id: filtro.disciplinaId } } : {},
      relations: { disciplina: true, requisito: true },
      order: { id: 'ASC' },
    });
  }

  async remove(id: number) {
    const result = await this.repo.delete(id);
    if (!result.affected) throw new NotFoundException(`Pré-requisito ${id} não encontrado`);
  }

  /**
   * Adicionar "disciplina exige requisito" cria um ciclo se `requisito`
   * já exige `disciplina` em algum nível da cadeia (A→B→C→A).
   */
  private async criariaCiclo(disciplinaId: number, requisitoId: number): Promise<boolean> {
    const todos = await this.repo.find({ relations: { disciplina: true, requisito: true } });
    const grafo = new Map<number, number[]>();
    for (const p of todos) {
      const lista = grafo.get(p.disciplina.id) ?? [];
      lista.push(p.requisito.id);
      grafo.set(p.disciplina.id, lista);
    }

    const visitados = new Set<number>();
    const fila = [requisitoId];
    while (fila.length > 0) {
      const atual = fila.shift()!;
      if (atual === disciplinaId) return true;
      if (visitados.has(atual)) continue;
      visitados.add(atual);
      fila.push(...(grafo.get(atual) ?? []));
    }
    return false;
  }
}
