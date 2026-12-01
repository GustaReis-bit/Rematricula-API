import { ArgumentsHost, Catch, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Response } from 'express';

const CODIGOS_DE_CONEXAO = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', '57P01', '57P03']);
const MENSAGENS_DE_CONEXAO = /timeout expired|Connection terminated|connect ETIMEDOUT|getaddrinfo/i;

/**
 * Quando o banco está inacessível (rede instável, Supabase fora do ar),
 * responde 503 com uma mensagem clara em vez de um 500 genérico.
 * Qualquer outro erro segue o tratamento padrão do Nest.
 */
@Catch()
export class DatabaseUnavailableFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('Database');

  catch(exception: unknown, host: ArgumentsHost) {
    const erro = exception as { code?: string; message?: string } | undefined;
    const ehConexao =
      (erro?.code && CODIGOS_DE_CONEXAO.has(erro.code)) || MENSAGENS_DE_CONEXAO.test(erro?.message ?? '');

    if (!ehConexao) return super.catch(exception, host);

    this.logger.warn(`Banco indisponível: ${erro?.message}`);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(HttpStatus.SERVICE_UNAVAILABLE)
      .json({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message: 'Não foi possível acessar o banco de dados. Verifique a conexão com a internet e tente novamente.',
        error: 'Service Unavailable',
      });
  }
}
