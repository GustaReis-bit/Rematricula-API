import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { mergeMap, Observable } from 'rxjs';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AuditoriaService } from './auditoria.service';
import { resumoDoResultado, semDadosSensiveis } from './resumo';

const ALTERACOES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Registra toda alteração bem-sucedida feita por alguém logado. Consultas (GET) e pedidos
 * sem login (login, "esqueci minha senha") ficam de fora; pedidos recusados também.
 * Espera a gravação antes de responder, para o registro já existir quando a tela recarregar.
 */
@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  constructor(private readonly auditoria: AuditoriaService) {}

  intercept(contexto: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = contexto.switchToHttp();
    const req = http.getRequest<Request & { user?: AuthUser }>();
    if (!ALTERACOES.has(req.method)) return next.handle();

    return next.handle().pipe(
      mergeMap(async (resposta: unknown) => {
        const usuario = req.user;
        if (usuario) {
          const resultado = resumoDoResultado(resposta);
          const dados = semDadosSensiveis(req.body);
          await this.auditoria.registrar({
            usuarioId: usuario.id,
            usuarioNome: usuario.nome,
            usuarioEmail: usuario.email,
            perfil: usuario.role,
            metodo: req.method,
            rota: `${req.baseUrl ?? ''}${(req.route as { path?: string } | undefined)?.path ?? req.path}`.slice(0, 120),
            caminho: req.originalUrl.split('?')[0].slice(0, 300),
            status: http.getResponse<Response>().statusCode,
            ip: req.ip ?? null,
            detalhes: {
              ...(Object.keys(req.params ?? {}).length > 0 ? { parametros: req.params } : {}),
              ...(dados && typeof dados === 'object' && Object.keys(dados).length > 0 ? { dados } : {}),
              ...(resultado ? { resultado } : {}),
            },
          });
        }
        return resposta;
      }),
    );
  }
}
