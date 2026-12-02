import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class AlterarSenhaDto {
  @ApiProperty({ example: 'Aluno@12345' })
  @IsString()
  @IsNotEmpty({ message: 'Informe a senha atual' })
  senhaAtual: string;

  @ApiProperty({ example: 'NovaSenha@123', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'A nova senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'A nova senha deve ter no máximo 72 caracteres' }) // limite do bcrypt
  novaSenha: string;
}
