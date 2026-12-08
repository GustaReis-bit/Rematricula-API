import type { ConfigService } from '@nestjs/config';
import { origensPermitidas } from '../../config/env.validation';

/** Nomes vêm do cadastro: no HTML, viram texto e nunca tags. */
export const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Endereço do site, para os links dos e-mails: o primeiro do CORS_ORIGIN. Com "*", não há como saber. */
export function enderecoDoSite(config: ConfigService): string | undefined {
  const origens = origensPermitidas(config.get<string>('CORS_ORIGIN'));
  return origens === '*' ? undefined : origens[0];
}

/** Moldura comum dos e-mails. `corpo` já deve estar escapado. */
export const moldura = (corpo: string) => `<div style="font-family: system-ui, sans-serif; color: #1e293b; max-width: 520px">
  ${corpo}
  <p style="font-size: 12px; color: #64748b">Este é um aviso automático do sistema de Rematrícula.</p>
</div>`;
