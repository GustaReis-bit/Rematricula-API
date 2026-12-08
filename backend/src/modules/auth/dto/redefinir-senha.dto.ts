import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class EsqueciSenhaDto {
  @ApiProperty({ example: 'maria@aluno.com' })
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  email: string;
}

export class RedefinirSenhaDto {
  @ApiProperty({ description: 'O código do link recebido por e-mail' })
  @IsString()
  @IsNotEmpty({ message: 'Link inválido' })
  @MaxLength(100, { message: 'Link inválido' })
  token: string;

  @ApiProperty({ example: 'NovaSenha@123', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'A nova senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'A nova senha deve ter no máximo 72 caracteres' }) // limite do bcrypt
  novaSenha: string;
}
