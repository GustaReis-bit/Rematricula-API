import { ApiProperty } from '@nestjs/swagger';

/** Formato padrão de todas as respostas de erro da API. */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Mensagem explicando o erro',
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;
}
