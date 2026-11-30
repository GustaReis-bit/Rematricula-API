import { ApiProperty } from '@nestjs/swagger';
import { Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';

/** "Para cursar `disciplina`, o aluno precisa ter sido aprovado em `requisito`." */
@Entity('pre_requisitos')
@Unique('uq_prerequisito_disciplina_requisito', ['disciplina', 'requisito'])
export class PreRequisito {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ type: () => Disciplina, description: 'Disciplina que exige o pré-requisito' })
  @ManyToOne(() => Disciplina, (d) => d.prerequisitos, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;

  @ApiProperty({ type: () => Disciplina, description: 'Disciplina que precisa ter sido aprovada' })
  @ManyToOne(() => Disciplina, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requisito_id' })
  requisito: Disciplina;
}
