import { Exclude } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../../common/enums/role.enum';

/**
 * Credenciais de acesso. Tanto admins quanto alunos são usuários;
 * o aluno tem, além disso, um registro na tabela `alunos`.
 */
@Entity('usuarios')
export class Usuario {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'Gustavo Reis' })
  @Column({ length: 120 })
  nome: string;

  @ApiProperty({ example: 'gustavo@example.com' })
  @Column({ length: 160, unique: true })
  email: string;

  /** Hash bcrypt. Nunca é selecionado por padrão nem serializado na resposta. */
  @Exclude()
  @Column({ select: false })
  senha: string;

  /**
   * Sobe a cada troca de senha e vai dentro do token: um token emitido antes da troca
   * deixa de valer (ex.: a sessão aberta num computador emprestado).
   */
  @Exclude()
  @Column({ name: 'versao_sessao', type: 'int', default: 0 })
  versaoSessao: number;

  /**
   * "Esqueci minha senha": hash SHA-256 do link enviado por e-mail e até quando ele vale.
   * Só o hash fica no banco: quem ler o banco não consegue usar o link.
   */
  @Exclude()
  @Column({ name: 'token_redefinicao', type: 'varchar', length: 64, nullable: true, select: false })
  tokenRedefinicao: string | null;

  @Exclude()
  @Column({ name: 'token_redefinicao_expira_em', type: 'timestamptz', nullable: true, select: false })
  tokenRedefinicaoExpiraEm: Date | null;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  @Column({ type: 'enum', enum: Role, enumName: 'usuario_role' })
  role: Role;

  @ApiProperty()
  @CreateDateColumn({ name: 'criado_em', type: 'timestamptz' })
  criadoEm: Date;
}
