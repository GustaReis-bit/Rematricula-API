import { Global, Module } from '@nestjs/common';
import { AlertaService } from './alerta.service';

@Global()
@Module({
  providers: [AlertaService],
  exports: [AlertaService],
})
export class MonitoramentoModule {}
