import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { PaginaDto, PaginacaoDto } from '../../../common/dto/paginacao.dto';
import { Aluno } from '../aluno.entity';
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateAlunoDto {
  @ApiProperty({ example: 'Maria Souza' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @ApiProperty({ example: 'maria@aluno.com' })
  @IsEmail()
  @MaxLength(160)
  email: string;

  @ApiProperty({ example: 'Aluno@12345', minLength: 8 })
  @IsString()
  @MinLength(8)
  senha: string;

  @ApiProperty({ example: '2023001', description: 'Registro acadêmico' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  ra: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  cursoId: number;
}

export class UpdateAlunoDto extends PartialType(CreateAlunoDto) {}

export class FiltroAlunoDto extends PaginacaoDto {
  @ApiPropertyOptional({ example: 'maria', description: 'Parte do nome, e-mail ou RA. Ignora maiúsculas e acentos.' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(100)
  busca?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cursoId?: number;
}

export class PaginaDeAlunosDto extends PaginaDto<Aluno> {
  @ApiProperty({ type: [Aluno] })
  declare itens: Aluno[];
}
