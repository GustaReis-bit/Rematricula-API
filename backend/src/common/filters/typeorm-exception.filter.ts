import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { AlertaService } from '../../modules/monitoramento/alerta.service';

/**
 * Converte erros do Postgres em respostas HTTP adequadas,
 * em vez de devolver 500 para qualquer problema de banco.
 */
@Catch(QueryFailedError)
export class TypeOrmExceptionFilter implements ExceptionFilter {
  constructor(private readonly alerta: AlertaService) {}

  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const driverError = (exception as any).driverError ?? {};
    const code: string | undefined = driverError.code;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Erro interno no banco de dados';

    switch (code) {
      case '23505': // unique_violation
        status = HttpStatus.CONFLICT;
        message = 'Registro duplicado: já existe um registro com esses dados';
        break;
      case '23503': // foreign_key_violation
        status = HttpStatus.CONFLICT;
        message = 'Operação não permitida: o registro está vinculado a outros dados';
        break;
      case '23502': // not_null_violation
      case '22P02': // invalid_text_representation
        status = HttpStatus.BAD_REQUEST;
        message = 'Dados inválidos para o banco de dados';
        break;
      default: {
        const req = host.switchToHttp().getRequest<Request>();
        this.alerta.registrar('erro', exception, { metodo: req.method, caminho: req.originalUrl?.split('?')[0] });
      }
    }

    res.status(status).json({
      statusCode: status,
      message,
      error: HttpStatus[status],
      detail: driverError.detail,
    });
  }
}
