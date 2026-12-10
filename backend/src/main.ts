import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configurarApp } from './config/app.config';
import { AlertaService } from './modules/monitoramento/alerta.service';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configurarApp(app);
  setupSwagger(app);

  // Erro numa tarefa em segundo plano (ex.: promover a lista de espera depois de responder): sem isso, só o Node veria
  const alerta = app.get(AlertaService);
  process.on('unhandledRejection', (motivo) => alerta.registrar('erro', motivo, { metodo: 'segundo plano' }));

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`API rodando em http://localhost:${port}`);
  logger.log(`Swagger em http://localhost:${port}/docs`);
}

bootstrap();
