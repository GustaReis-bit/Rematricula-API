import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Aluno } from '../aluno/aluno.entity';
import { Turma } from '../turma/turma.entity';
import { SituacaoMatricula } from './situacao-matricula.enum';

@Entity('matriculas')
@Unique('uq_matricula_aluno_turma', ['aluno', 'turma'])
export class Matricula {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ type: () => Aluno })
  @ManyToOne(() => Aluno, (a) => a.matriculas, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'aluno_id' })
  aluno: Aluno;

  @ApiProperty({ type: () => Turma })
  @ManyToOne(() => Turma, (t) => t.matriculas, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'turma_id' })
  turma: Turma;

  @ApiProperty({ enum: SituacaoMatricula, enumName: 'SituacaoMatricula' })
  @Column({
    type: 'enum',
    enum: SituacaoMatricula,
    enumName: 'situacao_matricula',
    default: SituacaoMatricula.MATRICULADO,
  })
  situacao: SituacaoMatricula;

  @ApiProperty()
  @CreateDateColumn({ name: 'data_matricula', type: 'timestamptz' })
  dataMatricula: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'atualizado_em', type: 'timestamptz' })
  atualizadoEm: Date;
}
