import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';
import { PreRequisitoController } from './prerequisito.controller';
import { PreRequisito } from './prerequisito.entity';
import { PreRequisitoService } from './prerequisito.service';

@Module({
  imports: [TypeOrmModule.forFeature([PreRequisito, Disciplina])],
  controllers: [PreRequisitoController],
  providers: [PreRequisitoService],
})
export class PreRequisitoModule {}
