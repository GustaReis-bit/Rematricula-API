import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginaDto, PaginacaoDto } from '../../../common/dto/paginacao.dto';
import { Auditoria } from '../auditoria.entity';

/** Áreas do sistema, pelo início da rota. */
export const AREAS = [
  'matriculas',
  'lista-espera',
  'turmas',
  'alunos',
  'disciplinas',
  'prerequisitos',
  'cursos',
  'periodos',
  'admins',
  'auth',
] as const;

export class FiltroAuditoriaDto extends PaginacaoDto {
  @ApiPropertyOptional({ example: 'maria', description: 'Parte do nome ou do e-mail de quem fez' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(100)
  busca?: string;

  @ApiPropertyOptional({ enum: AREAS, example: 'matriculas' })
  @IsOptional()
  @IsIn(AREAS)
  area?: (typeof AREAS)[number];
}

export class PaginaDeAuditoriaDto extends PaginaDto<Auditoria> {
  @ApiProperty({ type: [Auditoria] })
  declare itens: Auditoria[];
}
