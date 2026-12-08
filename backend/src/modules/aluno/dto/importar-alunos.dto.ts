import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const aparar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/**
 * Uma linha da planilha. A validação de formato (e-mail, tamanho...) é feita pelo serviço, linha a linha,
 * para a resposta dizer exatamente qual linha corrigir.
 */
export class LinhaImportacaoDto {
  @ApiProperty({ example: 'Maria Souza' })
  @Transform(aparar)
  @IsString()
  @MaxLength(500)
  nome: string;

  @ApiProperty({ example: 'maria@aluno.com' })
  @Transform(aparar)
  @IsString()
  @MaxLength(500)
  email: string;

  @ApiProperty({ example: '2026001' })
  @Transform(aparar)
  @IsString()
  @MaxLength(500)
  ra: string;

  @ApiProperty({ example: 'ES', description: 'Sigla do curso' })
  @Transform(aparar)
  @IsString()
  @MaxLength(500)
  curso: string;
}

export const MAX_LINHAS_IMPORTACAO = 1000;

export class ImportarAlunosDto {
  @ApiProperty({ type: [LinhaImportacaoDto], maxItems: MAX_LINHAS_IMPORTACAO })
  @IsArray()
  @ArrayMinSize(1, { message: 'A planilha não tem nenhum aluno' })
  @ArrayMaxSize(MAX_LINHAS_IMPORTACAO, { message: `Importe no máximo ${MAX_LINHAS_IMPORTACAO} alunos por vez` })
  @ValidateNested({ each: true })
  @Type(() => LinhaImportacaoDto)
  alunos: LinhaImportacaoDto[];

  @ApiPropertyOptional({
    default: false,
    description: 'Envia a cada aluno um e-mail com um link para criar a própria senha (vale por 7 dias)',
  })
  @IsOptional()
  @IsBoolean()
  enviarConvite?: boolean;
}

export class ErroDeLinhaDto {
  @ApiProperty({ example: 3, description: 'Número da linha na planilha (a 1 é o cabeçalho)' })
  linha: number;

  @ApiProperty({ example: 'E-mail inválido' })
  mensagem: string;
}

export class ResultadoImportacaoDto {
  @ApiProperty({ example: 42 })
  importados: number;

  @ApiProperty({ example: 42, description: 'Convites postos na fila de envio (0 se enviarConvite = false)' })
  convites: number;
}
