import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { LIBERADO_SEM_TROCAR_SENHA } from '../decorators/liberado-sem-trocar-senha.decorator';
import { AuthUser } from '../interfaces/auth-user.interface';

/**
 * Guard global: quem entrou com uma senha de exemplo (em produção) só acessa as rotas
 * marcadas com @LiberadoSemTrocarSenha() até trocar a senha.
 */
@Injectable()
export class TrocaDeSenhaGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const user: AuthUser | undefined = context.switchToHttp().getRequest().user;
    if (!user?.trocarSenha) return true;

    const liberado = this.reflector.getAllAndOverride<boolean>(LIBERADO_SEM_TROCAR_SENHA, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (liberado) return true;
    throw new ForbiddenException({
      statusCode: 403,
      error: 'Forbidden',
      motivo: 'TROCAR_SENHA',
      message: 'Esta conta usa uma senha de exemplo, que é pública. Troque a senha para continuar.',
    });
  }
}
