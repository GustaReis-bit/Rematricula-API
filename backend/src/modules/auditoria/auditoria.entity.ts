import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Uma alteração feita por alguém logado: quem, quando, o quê e um resumo dos dados.
 * Nome e e-mail são copiados na hora: o registro continua legível mesmo se o usuário for excluído.
 */
@Entity('auditoria')
@Index('ix_auditoria_criado_em', ['criadoEm'])
export class Auditoria {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_auditoria' })
  id: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'criado_em', type: 'timestamptz' })
  criadoEm: Date;

  @ApiProperty({ example: 1 })
  @Column({ name: 'usuario_id', type: 'int' })
  usuarioId: number;

  @ApiProperty({ example: 'Administrador' })
  @Column({ name: 'usuario_nome', length: 120 })
  usuarioNome: string;

  @ApiProperty({ example: 'admin@rematricula.com' })
  @Column({ name: 'usuario_email', length: 160 })
  usuarioEmail: string;

  @ApiProperty({ example: 'admin' })
  @Column({ length: 10 })
  perfil: string;

  @ApiProperty({ example: 'PATCH' })
  @Column({ length: 6 })
  metodo: string;

  @ApiProperty({ example: '/matriculas/:id/situacao', description: 'Rota, com os parâmetros no lugar dos valores' })
  @Column({ length: 120 })
  rota: string;

  @ApiProperty({ example: '/matriculas/42/situacao' })
  @Column({ length: 300 })
  caminho: string;

  @ApiProperty({ example: 200 })
  @Column({ type: 'int' })
  status: number;

  @ApiProperty({ example: '203.0.113.7', nullable: true })
  @Column({ type: 'varchar', length: 64, nullable: true })
  ip: string | null;

  @ApiProperty({
    example: { parametros: { id: '42' }, dados: { situacao: 'APROVADO' }, resultado: { aluno: 'Maria Souza', disciplina: 'ALG101' } },
    description: 'Parâmetros da rota, dados enviados (sem senhas) e um resumo do que foi alterado',
  })
  @Column({ type: 'jsonb', default: {} })
  detalhes: Record<string, unknown>;
}
