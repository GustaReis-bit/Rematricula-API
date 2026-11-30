import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Curso } from '../curso/curso.entity';
import { Matricula } from '../matricula/matricula.entity';
import { Usuario } from '../usuario/usuario.entity';

@Entity('alunos')
export class Aluno {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: '2023001', description: 'Registro acadêmico (RA)' })
  @Column({ length: 20, unique: true })
  ra: string;

  /** Dados de acesso (nome, e-mail, senha). Removido o usuário, o aluno vai junto. */
  @ApiProperty({ type: () => Usuario })
  @OneToOne(() => Usuario, { nullable: false, onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  @ApiProperty({ type: () => Curso })
  @ManyToOne(() => Curso, (c) => c.alunos, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'curso_id' })
  curso: Curso;

  @OneToMany(() => Matricula, (m) => m.aluno)
  matriculas: Matricula[];
}
