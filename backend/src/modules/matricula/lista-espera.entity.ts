import { ApiProperty } from '@nestjs/swagger';
import { CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Aluno } from '../aluno/aluno.entity';
import { Turma } from '../turma/turma.entity';

/**
 * Aluno esperando vaga numa turma lotada. A ordem é a de chegada (criado_em, e o id no empate).
 * Quando abre uma vaga, o primeiro da fila que ainda pode cursar a turma é matriculado sozinho.
 */
@Entity('lista_espera')
@Unique('uq_lista_espera_aluno_turma', ['aluno', 'turma'])
export class ListaEspera {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_lista_espera' })
  id: number;

  @ApiProperty({ type: () => Aluno })
  @ManyToOne(() => Aluno, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'aluno_id', foreignKeyConstraintName: 'FK_lista_espera_aluno' })
  aluno: Aluno;

  @ApiProperty({ type: () => Turma })
  @ManyToOne(() => Turma, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'turma_id', foreignKeyConstraintName: 'FK_lista_espera_turma' })
  turma: Turma;

  @ApiProperty()
  @CreateDateColumn({ name: 'criado_em', type: 'timestamptz' })
  criadoEm: Date;
}
