import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MatriculaController } from './matricula.controller';
import { Matricula } from './matricula.entity';
import { MatriculaService } from './matricula.service';

@Module({
  imports: [TypeOrmModule.forFeature([Matricula])],
  controllers: [MatriculaController],
  providers: [MatriculaService],
})
export class MatriculaModule {}
