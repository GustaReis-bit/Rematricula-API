import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from '@nestjs/common';
import type { Request } from 'express';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import { DatabaseUnavailableFilter } from '../common/filters/database-unavailable.filter';
import { TypeOrmExceptionFilter } from '../common/filters/typeorm-exception.filter';
import { AlertaService } from '../modules/monitoramento/alerta.service';
import { origensPermitidas } from './env.validation';

/** Cabeçalhos de segurança, CORS, proxy, validação, serialização e tratamento de erros. Usado pela API e pelos testes, para os dois se comportarem igual. */
export function configurarApp(app: INestApplication) {
  const config = app.get(ConfigService);

  // Cabeçalhos de segurança (nosniff, HSTS, bloqueio de iframe, CSP...). A página do Swagger funciona com o padrão.
  app.use(helmet());
  app.enableCors({ origin: origensPermitidas(config.get<string>('CORS_ORIGIN')) });
  // Atrás de um proxy, o IP do visitante vem no cabeçalho X-Forwarded-For. O limite de login depende dele,
  // e um número maior que o real deixaria o visitante inventar o próprio IP.
  app.getHttpAdapter().getInstance().set('trust proxy', Number(config.get('TRUST_PROXY', '0')));
  usarCabecalhoDeIp(app, config.get<string>('CLIENT_IP_HEADER'));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // remove campos não declarados no DTO
      forbidNonWhitelisted: true, // ...e avisa com 400 em vez de ignorar em silêncio
      transform: true,
    }),
  );
  // Aplica @Exclude() das entidades (ex.: nunca devolver a senha)
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  // O filtro "pega-tudo" vem primeiro; o específico de QueryFailedError tem prioridade sobre ele
  app.useGlobalFilters(
    new DatabaseUnavailableFilter(app.get(HttpAdapterHost).httpAdapter, app.get(AlertaService)),
    new TypeOrmExceptionFilter(app.get(AlertaService)),
  );
}

/**
 * Alguns provedores informam o IP do visitante num cabeçalho próprio, que o visitante não consegue forjar.
 * No Render, que fica atrás da Cloudflare, é o CF-Connecting-IP. Sem o cabeçalho, vale o IP calculado pelo TRUST_PROXY.
 */
function usarCabecalhoDeIp(app: INestApplication, cabecalho?: string) {
  if (!cabecalho) return;
  const nome = cabecalho.toLowerCase();
  app.use((req: Request, _res: unknown, next: () => void) => {
    const valor = req.headers[nome];
    if (typeof valor === 'string' && valor.trim()) {
      Object.defineProperty(req, 'ip', { value: valor.trim(), configurable: true });
    }
    next();
  });
}
