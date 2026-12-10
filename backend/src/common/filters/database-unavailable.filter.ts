import { ArgumentsHost, Catch, HttpException, HttpServer, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AlertaService } from '../../modules/monitoramento/alerta.service';

const CODIGOS_DE_CONEXAO = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', '57P01', '57P03']);
const MENSAGENS_DE_CONEXAO = /timeout expired|Connection terminated|connect ETIMEDOUT|getaddrinfo/i;

/**
 * Filtro "pega-tudo":
 * - banco inacessível (rede instável, Supabase fora do ar): responde 503 com uma mensagem clara, em vez de um 500 genérico;
 * - erro que ninguém previu (vira 500): avisa pelo AlertaService (log e, se configurado, e-mail);
 * - erros esperados (400, 404, 409...) seguem o tratamento padrão do Nest, sem alerta.
 */
@Catch()
export class DatabaseUnavailableFilter extends BaseExceptionFilter {
  constructor(
    adaptador: HttpServer,
    private readonly alerta: AlertaService,
  ) {
    super(adaptador);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const req = host.switchToHttp().getRequest<Request>();
    const contexto = { metodo: req.method, caminho: req.originalUrl?.split('?')[0] };
    const erro = exception as { code?: string; message?: string } | undefined;
    const ehConexao =
      (erro?.code && CODIGOS_DE_CONEXAO.has(erro.code)) || MENSAGENS_DE_CONEXAO.test(erro?.message ?? '');

    if (!ehConexao) {
      // HttpException é resposta planejada (inclusive um 503 de propósito); o resto vira 500 e merece aviso
      const planejado = exception instanceof HttpException && exception.getStatus() !== HttpStatus.INTERNAL_SERVER_ERROR;
      if (!planejado) this.alerta.registrar('erro', exception, contexto);
      return super.catch(exception, host);
    }

    this.alerta.registrar('banco', exception, contexto);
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
