import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { AuthUser, JwtPayload } from '../../common/interfaces/auth-user.interface';
import { Aluno } from '../aluno/aluno.entity';
import { UsuarioService } from '../usuario/usuario.service';
import { AlterarSenhaDto } from './dto/alterar-senha.dto';
import { LoginDto, LoginResponseDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(Aluno) private readonly alunoRepo: Repository<Aluno>,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const usuario = await this.usuarioService.findByEmailWithPassword(dto.email);
    // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem)
    const senhaOk = usuario ? await this.usuarioService.comparePassword(dto.senha, usuario.senha) : false;
    if (!usuario || !senhaOk) throw new UnauthorizedException('E-mail ou senha inválidos');

    const payload: JwtPayload = { sub: usuario.id, email: usuario.email, role: usuario.role };
    if (usuario.role === Role.ALUNO) {
      const aluno = await this.alunoRepo.findOne({ where: { usuario: { id: usuario.id } } });
      if (!aluno) throw new UnauthorizedException('Cadastro de aluno não encontrado');
      payload.alunoId = aluno.id;
    }

    return {
      access_token: await this.jwtService.signAsync(payload),
      token_type: 'Bearer',
      expires_in: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
    };
  }

  alterarSenha(usuarioId: number, dto: AlterarSenhaDto) {
    return this.usuarioService.alterarSenha(usuarioId, dto.senhaAtual, dto.novaSenha);
  }

  /** Chamado pela JwtStrategy a cada requisição: garante que o usuário ainda existe. */
  async validatePayload(payload: JwtPayload): Promise<AuthUser> {
    const usuario = await this.usuarioService.findById(payload.sub);
    if (!usuario) throw new UnauthorizedException('Usuário não existe mais');
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      alunoId: payload.alunoId,
    };
  }
}
