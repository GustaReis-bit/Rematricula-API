import { Body, Controller, Get, HttpCode, HttpStatus, Ip, Patch, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { LiberadoSemTrocarSenha } from '../../common/decorators/liberado-sem-trocar-senha.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AuthService } from './auth.service';
import { AlterarSenhaDto } from './dto/alterar-senha.dto';
import { LoginDto, LoginResponseDto, MeResponseDto } from './dto/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login (admin ou aluno)',
    description: 'Retorna o token JWT. Copie o `access_token` e use no botão **Authorize**.',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({ description: 'E-mail ou senha inválidos' })
  @ApiTooManyRequestsResponse({ description: 'Bloqueado por 15 minutos após 5 senhas incorretas' })
  login(@Body() dto: LoginDto, @Ip() ip: string) {
    return this.authService.login(dto, ip);
  }

  @Get('me')
  @LiberadoSemTrocarSenha()
  @ApiAuth()
  @ApiOperation({ summary: 'Dados do usuário autenticado' })
  @ApiOkResponse({ type: MeResponseDto })
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Patch('senha')
  @LiberadoSemTrocarSenha()
  @ApiAuth()
  @ApiOperation({
    summary: 'Troca a própria senha (admin ou aluno)',
    description: 'Encerra as outras sessões do usuário e devolve um token novo para esta.',
  })
  @ApiOkResponse({ type: LoginResponseDto, description: 'Senha alterada; use o token novo' })
  @ApiBadRequestResponse({ description: 'Senha atual incorreta, ou nova senha inválida ou de exemplo' })
  @ApiTooManyRequestsResponse({ description: 'Bloqueado por 15 minutos após 5 senhas incorretas' })
  alterarSenha(@Body() dto: AlterarSenhaDto, @CurrentUser() user: AuthUser) {
    return this.authService.alterarSenha(user.id, dto);
  }
}
