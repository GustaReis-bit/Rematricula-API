import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** `?pagina=2&porPagina=20` nas listas paginadas. */
export class PaginacaoDto {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  porPagina: number = 20;
}

/** Resposta das listas paginadas: os itens da página e quantos existem ao todo. */
export class PaginaDto<T> {
  itens: T[];

  @ApiProperty({ example: 57, description: 'Total de itens com os filtros aplicados (todas as páginas)' })
  total: number;

  @ApiProperty({ example: 1 })
  pagina: number;

  @ApiProperty({ example: 20 })
  porPagina: number;

  @ApiProperty({ example: 3 })
  totalPaginas: number;

  constructor(itens: T[], total: number, { pagina, porPagina }: PaginacaoDto) {
    this.itens = itens;
    this.total = total;
    this.pagina = pagina;
    this.porPagina = porPagina;
    this.totalPaginas = Math.ceil(total / porPagina);
  }
}

/** Escapa % e _ para o texto da busca valer literalmente dentro de um LIKE. */
export const escaparLike = (texto: string) => texto.replace(/[\\%_]/g, (c) => `\\${c}`);
