import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioModule } from '../usuario/usuario.module';
import { AlunoController } from './aluno.controller';
import { Aluno } from './aluno.entity';
import { AlunoService } from './aluno.service';

@Module({
  imports: [TypeOrmModule.forFeature([Aluno]), UsuarioModule],
  controllers: [AlunoController],
  providers: [AlunoService],
  exports: [AlunoService],
})
export class AlunoModule {}
