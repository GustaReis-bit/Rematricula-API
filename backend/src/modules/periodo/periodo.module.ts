import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PeriodoController } from './periodo.controller';
import { PeriodoLetivo } from './periodo-letivo.entity';
import { PeriodoService } from './periodo.service';

@Module({
  imports: [TypeOrmModule.forFeature([PeriodoLetivo])],
  controllers: [PeriodoController],
  providers: [PeriodoService],
  exports: [PeriodoService],
})
export class PeriodoModule {}
