import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Matches, Min } from 'class-validator';
import { SituacaoMatricula } from '../situacao-matricula.enum';

export class CreateMatriculaDto {
  @ApiProperty({ example: 1, description: 'Turma em que o aluno quer se matricular' })
  @IsInt()
  @Min(1)
  turmaId: number;
}

export class AtualizarSituacaoDto {
  @ApiProperty({ enum: SituacaoMatricula, enumName: 'SituacaoMatricula', example: SituacaoMatricula.APROVADO })
  @IsEnum(SituacaoMatricula)
  situacao: SituacaoMatricula;
}

export class FiltroMatriculaDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  turmaId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  alunoId?: number;

  @ApiPropertyOptional({ enum: SituacaoMatricula, enumName: 'SituacaoMatricula' })
  @IsOptional()
  @IsEnum(SituacaoMatricula)
  situacao?: SituacaoMatricula;

  @ApiPropertyOptional({ example: '2026.1' })
  @IsOptional()
  @Matches(/^\d{4}\.[12]$/, { message: 'periodoLetivo deve estar no formato AAAA.S' })
  periodoLetivo?: string;
}
