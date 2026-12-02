import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import { DatabaseUnavailableFilter } from '../common/filters/database-unavailable.filter';
import { TypeOrmExceptionFilter } from '../common/filters/typeorm-exception.filter';

/** Validação, serialização e tratamento de erros. Usado pela API e pelos testes, para os dois se comportarem igual. */
export function configurarApp(app: INestApplication) {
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
    new DatabaseUnavailableFilter(app.get(HttpAdapterHost).httpAdapter),
    new TypeOrmExceptionFilter(),
  );
}
