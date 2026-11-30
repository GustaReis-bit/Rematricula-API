import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Disciplina } from '../disciplina/disciplina.entity';
import { Matricula } from '../matricula/matricula.entity';
import { DiaSemana } from './dia-semana.enum';

@Entity('turmas')
export class Turma {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ type: () => Disciplina })
  @ManyToOne(() => Disciplina, (d) => d.turmas, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;

  @ApiProperty({ example: 'Prof. João Silva' })
  @Column({ length: 120 })
  professor: string;

  @ApiProperty({ enum: DiaSemana, enumName: 'DiaSemana' })
  @Column({ name: 'dia_semana', type: 'enum', enum: DiaSemana, enumName: 'dia_semana' })
  diaSemana: DiaSemana;

  @ApiProperty({ example: '08:00', description: 'Formato HH:MM' })
  @Column({ name: 'hora_inicio', length: 5 })
  horaInicio: string;

  @ApiProperty({ example: '10:00', description: 'Formato HH:MM' })
  @Column({ name: 'hora_fim', length: 5 })
  horaFim: string;

  @ApiProperty({ example: '2026.1', description: 'Ano.semestre' })
  @Column({ name: 'periodo_letivo', length: 6 })
  periodoLetivo: string;

  @ApiProperty({ example: 40, description: 'Total de vagas da turma' })
  @Column({ type: 'int' })
  vagas: number;

  @OneToMany(() => Matricula, (m) => m.turma)
  matriculas: Matricula[];

  /** Campos calculados (não existem no banco). */
  @ApiProperty({ example: 12, required: false })
  matriculados?: number;

  @ApiProperty({ example: 28, required: false })
  vagasDisponiveis?: number;
}
