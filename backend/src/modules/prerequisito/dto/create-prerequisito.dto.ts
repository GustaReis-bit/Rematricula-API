import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class CreatePreRequisitoDto {
  @ApiProperty({ example: 2, description: 'Disciplina que passa a exigir o pré-requisito' })
  @IsInt()
  @Min(1)
  disciplinaId: number;

  @ApiProperty({ example: 1, description: 'Disciplina que deve ter sido aprovada antes' })
  @IsInt()
  @Min(1)
  requisitoId: number;
}

export class FiltroPreRequisitoDto {
  @ApiPropertyOptional({ example: 2, description: 'Lista só os pré-requisitos desta disciplina' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  disciplinaId?: number;
}
