import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { ehSenhaDeExemplo } from '../../common/senhas-de-exemplo';
import { AuthUser, JwtPayload } from '../../common/interfaces/auth-user.interface';
import { Aluno } from '../aluno/aluno.entity';
import { EmailService } from '../email/email.service';
import { enderecoDoSite } from '../email/html';
import { Usuario } from '../usuario/usuario.entity';
import { UsuarioService } from '../usuario/usuario.service';
import { AlterarSenhaDto } from './dto/alterar-senha.dto';
import { LoginDto, LoginResponseDto } from './dto/login.dto';
import { EsqueciSenhaDto, RedefinirSenhaDto } from './dto/redefinir-senha.dto';
import { emailDeConvite, emailDeRedefinicao } from './email-redefinicao';
import { TentativasService } from './tentativas.service';

/** Por quanto tempo o link de "esqueci minha senha" vale. */
export const VALIDADE_LINK_MINUTOS = 60;
/** Intervalo mínimo entre dois e-mails de redefinição para a mesma conta (evita encher a caixa de alguém). */
export const INTERVALO_ENTRE_LINKS_MS = 2 * 60 * 1000;
/** Por quanto tempo vale o convite enviado a quem foi importado pela planilha. */
export const VALIDADE_CONVITE_DIAS = 7;

const hashDoToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly logger = new Logger('Auth');

  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly tentativas: TentativasService,
    private readonly email: EmailService,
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

  /**
   * "Esqueci minha senha": envia um link de uso único por e-mail.
   * A resposta é a mesma exista ou não a conta, e não espera o e-mail, para não revelar quais e-mails existem.
   */
  async esqueciSenha(dto: EsqueciSenhaDto, ip: string): Promise<void> {
    // Todo pedido conta: no máximo 5 a cada 15 minutos por IP
    await this.tentativas.executar(`esqueci:${ip}`, async () => null, 'Muitos pedidos de redefinição de senha');
    void this.enviarLinkDeRedefinicao(dto.email).catch((erro: Error) =>
      this.logger.warn(`Não foi possível enviar o link de redefinição: ${erro.message}`),
    );
  }

  private async enviarLinkDeRedefinicao(email: string) {
    const usuario = await this.usuarioService.findParaRedefinicao(email);
    if (!usuario) return;

    // Um link de 1 hora enviado há menos de 2 minutos ainda está a caminho: não manda outro.
    // (Um convite de 7 dias não segura o pedido: quem o perdeu pode pedir um link novo.)
    const restante = (usuario.tokenRedefinicaoExpiraEm?.getTime() ?? 0) - Date.now();
    const validade = VALIDADE_LINK_MINUTOS * 60_000;
    if (restante > validade - INTERVALO_ENTRE_LINKS_MS && restante <= validade) return;

    const site = enderecoDoSite(this.config);
    if (!site) {
      this.logger.warn('Sem CORS_ORIGIN com o endereço do site, não há como montar o link de redefinição de senha.');
      return;
    }

    const token = randomBytes(32).toString('base64url');
    await this.usuarioService.salvarTokenRedefinicao(
      usuario.id,
      hashDoToken(token),
      new Date(Date.now() + VALIDADE_LINK_MINUTOS * 60_000),
    );
    const link = `${site}/redefinir-senha?token=${token}`;
    const enviado = await this.email.enviar(emailDeRedefinicao(usuario.nome, usuario.email, link, VALIDADE_LINK_MINUTOS));
    // Na sua máquina, sem o Resend configurado, o link aparece no terminal da API
    if (!enviado && this.config.get<string>('NODE_ENV') !== 'production') {
      this.logger.log(`Link de redefinição de senha para ${usuario.email}: ${link}`);
    }
  }

  /**
   * Convite para quem foi cadastrado sem senha conhecida (importação pela planilha): um link de 7 dias
   * para criar a própria senha. Envia um por vez, em segundo plano; quem não receber pode usar "Esqueci minha senha".
   */
  async enviarConvites(usuarios: { id: number; nome: string; email: string }[]) {
    const site = enderecoDoSite(this.config);
    if (!site) {
      this.logger.warn('Sem CORS_ORIGIN com o endereço do site, não há como montar os links dos convites.');
      return;
    }
    for (const usuario of usuarios) {
      try {
        const token = randomBytes(32).toString('base64url');
        await this.usuarioService.salvarTokenRedefinicao(
          usuario.id,
          hashDoToken(token),
          new Date(Date.now() + VALIDADE_CONVITE_DIAS * 24 * 60 * 60_000),
        );
        const link = `${site}/redefinir-senha?token=${token}&convite=1`;
        const enviado = await this.email.enviar(emailDeConvite(usuario.nome, usuario.email, link, VALIDADE_CONVITE_DIAS));
        if (!enviado && this.config.get<string>('NODE_ENV') !== 'production') {
          this.logger.log(`Convite para ${usuario.email}: ${link}`);
        }
      } catch (erro) {
        this.logger.warn(`Não foi possível enviar o convite para ${usuario.email}: ${(erro as Error).message}`);
      }
    }
  }

  /** Troca a senha pelo link do e-mail. O link só vale uma vez, e as sessões abertas são encerradas. */
  async redefinirSenha(dto: RedefinirSenhaDto): Promise<void> {
    if (ehSenhaDeExemplo(dto.novaSenha)) {
      throw new BadRequestException('Essa é uma senha de exemplo, que é pública. Escolha outra.');
    }
    const usuarioId = await this.usuarioService.consumirTokenRedefinicao(hashDoToken(dto.token));
    if (!usuarioId) throw new BadRequestException('O link expirou ou já foi usado. Peça um novo.');
    await this.usuarioService.update(usuarioId, { senha: dto.novaSenha });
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
