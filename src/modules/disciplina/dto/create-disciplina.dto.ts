import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateDisciplinaDto {
  @ApiProperty({ example: 'MAT101' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  codigo: string;

  @ApiProperty({ example: 'Cálculo I' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @ApiProperty({ example: 60, description: 'Carga horária em horas' })
  @IsInt()
  @Min(1)
  @Max(1000)
  cargaHoraria: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  cursoId: number;
}

export class UpdateDisciplinaDto extends PartialType(CreateDisciplinaDto) {}

export class FiltroDisciplinaDto {
  @ApiPropertyOptional({ example: 1, description: 'Filtra pelo curso' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cursoId?: number;
}
