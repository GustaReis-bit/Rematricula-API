import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Curso } from '../curso/curso.entity';
import { PreRequisito } from '../prerequisito/prerequisito.entity';
import { Turma } from '../turma/turma.entity';

@Entity('disciplinas')
export class Disciplina {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'MAT101' })
  @Column({ length: 20, unique: true })
  codigo: string;

  @ApiProperty({ example: 'Cálculo I' })
  @Column({ length: 120 })
  nome: string;

  @ApiProperty({ example: 60 })
  @Column({ name: 'carga_horaria', type: 'int' })
  cargaHoraria: number;

  @ApiProperty({ type: () => Curso })
  @ManyToOne(() => Curso, (c) => c.disciplinas, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'curso_id' })
  curso: Curso;

  /** Disciplinas que precisam ter sido aprovadas antes de cursar esta. */
  @ApiProperty({ type: () => [PreRequisito], required: false })
  @OneToMany(() => PreRequisito, (p) => p.disciplina)
  prerequisitos: PreRequisito[];

  @OneToMany(() => Turma, (t) => t.disciplina)
  turmas: Turma[];
}
