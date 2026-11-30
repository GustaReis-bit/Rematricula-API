import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Curso } from '../curso/curso.entity';
import { DisciplinaController } from './disciplina.controller';
import { Disciplina } from './disciplina.entity';
import { DisciplinaService } from './disciplina.service';

@Module({
  imports: [TypeOrmModule.forFeature([Disciplina, Curso])],
  controllers: [DisciplinaController],
  providers: [DisciplinaService],
  exports: [DisciplinaService],
})
export class DisciplinaModule {}
