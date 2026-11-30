import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Aluno } from '../aluno/aluno.entity';
import { Disciplina } from '../disciplina/disciplina.entity';

@Entity('cursos')
export class Curso {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'Engenharia de Software' })
  @Column({ length: 120 })
  nome: string;

  @ApiProperty({ example: 'ES' })
  @Column({ length: 10, unique: true })
  sigla: string;

  @OneToMany(() => Disciplina, (d) => d.curso)
  disciplinas: Disciplina[];

  @OneToMany(() => Aluno, (a) => a.curso)
  alunos: Aluno[];
}
