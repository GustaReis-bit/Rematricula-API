import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { DiaSemana } from '../dia-semana.enum';

const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const PERIODO_REGEX = /^\d{4}\.[12]$/;

export class CreateTurmaDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  disciplinaId: number;

  @ApiProperty({ example: 'Prof. João Silva' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  professor: string;

  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana', example: DiaSemana.SEGUNDA })
  @IsEnum(DiaSemana)
  diaSemana: DiaSemana;

  @ApiProperty({ example: '08:00' })
  @Matches(HORA_REGEX, { message: 'horaInicio deve estar no formato HH:MM' })
  horaInicio: string;

  @ApiProperty({ example: '10:00' })
  @Matches(HORA_REGEX, { message: 'horaFim deve estar no formato HH:MM' })
  horaFim: string;

  @ApiProperty({ example: '2026.1', description: 'Ano.semestre (1 ou 2)' })
  @Matches(PERIODO_REGEX, { message: 'periodoLetivo deve estar no formato AAAA.S (ex.: 2026.1)' })
  periodoLetivo: string;

  @ApiProperty({ example: 40 })
  @IsInt()
  @Min(1)
  @Max(500)
  vagas: number;
}

export class UpdateTurmaDto extends PartialType(CreateTurmaDto) {}

export class FiltroTurmaDto {
  @ApiPropertyOptional({ example: '2026.1' })
  @IsOptional()
  @Matches(PERIODO_REGEX, { message: 'periodoLetivo deve estar no formato AAAA.S (ex.: 2026.1)' })
  periodoLetivo?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  disciplinaId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cursoId?: number;
}
