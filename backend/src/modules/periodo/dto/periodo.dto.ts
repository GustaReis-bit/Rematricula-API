import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional, Matches } from 'class-validator';
import { PeriodoLetivo } from '../periodo-letivo.entity';

export class CreatePeriodoDto {
  @ApiProperty({ example: '2026.1', description: 'Ano.semestre (1 ou 2)' })
  @Matches(/^\d{4}\.[12]$/, { message: 'codigo deve estar no formato AAAA.S (ex.: 2026.1)' })
  codigo: string;

  @ApiProperty({ example: '2026-01-20T00:00:00-03:00', description: 'Abertura da rematrícula (ISO 8601)' })
  @IsDateString({}, { message: 'inicioRematricula deve ser uma data ISO 8601' })
  inicioRematricula: string;

  @ApiProperty({ example: '2026-02-10T23:59:59-03:00', description: 'Encerramento da rematrícula (ISO 8601)' })
  @IsDateString({}, { message: 'fimRematricula deve ser uma data ISO 8601' })
  fimRematricula: string;

  @ApiPropertyOptional({ default: false, description: 'Torna este o período atual (desmarca os demais)' })
  @IsOptional()
  @IsBoolean()
  atual?: boolean;
}

export class UpdatePeriodoDto extends PartialType(OmitType(CreatePeriodoDto, ['codigo'] as const)) {}

export class PeriodoAtualDto {
  @ApiProperty({ type: PeriodoLetivo, nullable: true, description: 'null se nenhum período foi definido como atual' })
  periodo: PeriodoLetivo | null;

  @ApiProperty({ example: true })
  rematriculaAberta: boolean;
}
