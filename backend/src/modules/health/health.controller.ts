import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';

/**
 * Diz se a API está no ar. Usado pelo Render e pelo front, que espera a API "acordar".
 * Não consulta o banco de propósito: se o Supabase oscilar, reiniciar a API não resolveria.
 */
@ApiExcludeController()
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  verificar() {
    return { status: 'ok' };
  }
}
