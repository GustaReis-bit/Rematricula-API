import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { Role } from '../../../common/enums/role.enum';

export class LoginDto {
  @ApiProperty({ example: 'admin@rematricula.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Admin@12345' })
  @IsString()
  @IsNotEmpty()
  senha: string;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'Token JWT — use no botão "Authorize" do Swagger' })
  access_token: string;

  @ApiProperty({ example: 'Bearer' })
  token_type: string;

  @ApiProperty({ example: '1h' })
  expires_in: string;
}

export class MeResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Maria Souza' })
  nome: string;

  @ApiProperty({ example: 'maria@aluno.com' })
  email: string;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role: Role;

  @ApiProperty({ example: 1, required: false, description: 'Presente apenas para alunos' })
  alunoId?: number;

  @ApiProperty({
    example: true,
    required: false,
    description: 'Presente quando a pessoa entrou com uma senha de exemplo: só pode trocar a senha',
  })
  trocarSenha?: boolean;
}
