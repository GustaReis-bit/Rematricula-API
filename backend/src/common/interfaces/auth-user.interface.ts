import { Role } from '../enums/role.enum';

/** Conteúdo assinado dentro do JWT. */
export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
  alunoId?: number;
  /** Versão da sessão do usuário quando o token foi emitido (ver Usuario.versaoSessao). */
  ver?: number;
  /** Entrou com uma senha de exemplo: só pode trocar a senha (ver TrocaDeSenhaGuard). */
  trocarSenha?: true;
}

/** Usuário autenticado disponível em `req.user` (via @CurrentUser()). */
export interface AuthUser {
  id: number;
  nome: string;
  email: string;
  role: Role;
  alunoId?: number;
  trocarSenha?: boolean;
}
