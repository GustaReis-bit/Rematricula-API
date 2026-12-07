import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { ehSenhaDeExemplo } from '../../common/senhas-de-exemplo';
import { AuthUser, JwtPayload } from '../../common/interfaces/auth-user.interface';
import { Aluno } from '../aluno/aluno.entity';
import { Usuario } from '../usuario/usuario.entity';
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
    return this.emitirToken(usuario, this.bloquearSenhasDeExemplo() && ehSenhaDeExemplo(dto.senha));
  }

  /**
   * Em produção, as senhas de exemplo (públicas no repositório) só servem para trocar a senha.
   * Em desenvolvimento ficam liberadas, para os dados de demonstração funcionarem.
   */
  private bloquearSenhasDeExemplo() {
    return (
      this.config.get<string>('NODE_ENV') === 'production' || this.config.get<string>('BLOQUEAR_SENHAS_DE_EXEMPLO') === 'true'
    );
  }

  private async emitirToken(usuario: Usuario, trocarSenha = false): Promise<LoginResponseDto> {
    const payload: JwtPayload = { sub: usuario.id, email: usuario.email, role: usuario.role, ver: usuario.versaoSessao };
    if (trocarSenha) payload.trocarSenha = true;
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

  /**
   * Troca a senha e devolve um token novo: os tokens antigos, inclusive o desta sessão,
   * deixam de valer. Senha atual errada responde 400 (e não 401) porque o token continua válido.
   */
  async alterarSenha(usuarioId: number, dto: AlterarSenhaDto): Promise<LoginResponseDto> {
    const senhaCorreta = await this.tentativas.executar(`senha:${usuarioId}`, async () =>
      (await this.usuarioService.senhaConfere(usuarioId, dto.senhaAtual)) ? true : null,
    );
    if (!senhaCorreta) throw new BadRequestException('A senha atual está incorreta');
    if (dto.senhaAtual === dto.novaSenha) {
      throw new BadRequestException('A nova senha deve ser diferente da atual');
    }
    if (ehSenhaDeExemplo(dto.novaSenha)) {
      throw new BadRequestException('Essa é uma senha de exemplo, que é pública. Escolha outra.');
    }
    const usuario = await this.usuarioService.update(usuarioId, { senha: dto.novaSenha });
    return this.emitirToken(usuario);
  }

  /** Chamado pela JwtStrategy a cada requisição: o usuário ainda existe e a senha não mudou depois do token. */
  async validatePayload(payload: JwtPayload): Promise<AuthUser> {
    const usuario = await this.usuarioService.findById(payload.sub);
    if (!usuario) throw new UnauthorizedException('Usuário não existe mais');
    // Tokens emitidos antes desta mudança não têm `ver`: valem como versão 0
    if ((payload.ver ?? 0) !== usuario.versaoSessao) {
      throw new UnauthorizedException('A senha foi alterada. Faça login novamente.');
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      alunoId: payload.alunoId,
      ...(payload.trocarSenha ? { trocarSenha: true } : {}),
    };
  }
}
