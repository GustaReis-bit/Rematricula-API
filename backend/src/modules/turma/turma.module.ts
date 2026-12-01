import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';
import { TurmaController } from './turma.controller';
import { Turma } from './turma.entity';
import { TurmaService } from './turma.service';

@Module({
  imports: [TypeOrmModule.forFeature([Turma, Disciplina])],
  controllers: [TurmaController],
  providers: [TurmaService],
  exports: [TurmaService],
})
export class TurmaModule {}
