import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '../../common/decorators/public.decorator';
import { AlertaService } from '../monitoramento/alerta.service';

/**
 * Diz se a API está no ar. Usado pelo Render e pelo front, que espera a API "acordar".
 * Não consulta o banco de propósito: se o Supabase oscilar, reiniciar a API não resolveria.
 *
 * Não se chama /health porque o escudo do Brave (lista EasyPrivacy) bloqueia `onrender.com/health`.
 */
@ApiExcludeController()
@Controller('status')
export class StatusController {
  constructor(
    private readonly banco: DataSource,
    private readonly alerta: AlertaService,
  ) {}

  @Public()
  @Get()
  verificar() {
    return { status: 'ok' };
  }

  /** Para o monitoramento (GitHub Actions): confere também se o banco responde. 503 se não responder em 5 s. */
  @Public()
  @Get('banco')
  async verificarBanco() {
    try {
      await Promise.race([
        this.banco.query('SELECT 1'),
        new Promise((_, falhar) => setTimeout(() => falhar(new Error('O banco não respondeu em 5 s')), 5000).unref()),
      ]);
      return { status: 'ok', banco: 'ok' };
    } catch (erro) {
      this.alerta.registrar('banco', erro, { metodo: 'GET', caminho: '/status/banco' });
      throw new ServiceUnavailableException('O banco de dados não está respondendo');
    }
  }
}
