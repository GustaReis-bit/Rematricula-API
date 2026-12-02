import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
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
import { TentativasService } from './tentativas.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly tentativas: TentativasService,
    @InjectRepository(Aluno) private readonly alunoRepo: Repository<Aluno>,
  ) {}

  async login(dto: LoginDto, ip: string): Promise<LoginResponseDto> {
    // Por e-mail + IP: errar a senha de alguém não bloqueia essa pessoa em outra rede
    const chave = `login:${ip}:${dto.email.trim().toLowerCase()}`;
    const usuario = await this.tentativas.executar(chave, async () => {
      const encontrado = await this.usuarioService.findByEmailWithPassword(dto.email);
      if (!encontrado) return null;
      return (await this.usuarioService.comparePassword(dto.senha, encontrado.senha)) ? encontrado : null;
    });
    // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem)
    if (!usuario) throw new UnauthorizedException('E-mail ou senha inválidos');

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

  /** Senha atual errada responde 400 (e não 401) porque o token continua válido. */
  async alterarSenha(usuarioId: number, dto: AlterarSenhaDto) {
    const senhaCorreta = await this.tentativas.executar(`senha:${usuarioId}`, async () =>
      (await this.usuarioService.senhaConfere(usuarioId, dto.senhaAtual)) ? true : null,
    );
    if (!senhaCorreta) throw new BadRequestException('A senha atual está incorreta');
    if (dto.senhaAtual === dto.novaSenha) {
      throw new BadRequestException('A nova senha deve ser diferente da atual');
    }
    await this.usuarioService.update(usuarioId, { senha: dto.novaSenha });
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
