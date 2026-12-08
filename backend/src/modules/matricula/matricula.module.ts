import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PeriodoModule } from '../periodo/periodo.module';
import { ListaEsperaController } from './lista-espera.controller';
import { ListaEspera } from './lista-espera.entity';
import { MatriculaController } from './matricula.controller';
import { Matricula } from './matricula.entity';
import { MatriculaService } from './matricula.service';

@Module({
  imports: [TypeOrmModule.forFeature([Matricula, ListaEspera]), PeriodoModule],
  controllers: [MatriculaController, ListaEsperaController],
  providers: [MatriculaService],
  // A turma usa a promoção da lista de espera quando ganha vagas
  exports: [MatriculaService],
})
export class MatriculaModule {}
