import { ClassSerializerInterceptor, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { DatabaseUnavailableFilter } from './common/filters/database-unavailable.filter';
import { TypeOrmExceptionFilter } from './common/filters/typeorm-exception.filter';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.enableCors({ origin: config.get<string>('CORS_ORIGIN', '*') });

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

  setupSwagger(app);

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`API rodando em http://localhost:${port}`);
  logger.log(`Swagger em http://localhost:${port}/docs`);
}

bootstrap();
