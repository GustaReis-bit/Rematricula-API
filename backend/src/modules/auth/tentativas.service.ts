import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

export const MAX_TENTATIVAS = 5;
export const BLOQUEIO_MS = 15 * 60 * 1000;
const LIMPEZA_A_CADA = 1000;

interface Registro {
  tentativas: number;
  expiraEm: number;
}

/**
 * Limita tentativas de senha: depois de 5 erros, a chave fica bloqueada até completar 15 minutos
 * da última tentativa aceita. Acertar a senha zera a contagem.
 *
 * Fica em memória: reiniciar a API zera as contagens, e com mais de uma instância
 * cada uma conta separadamente (nesse caso, trocar por Redis).
 */
@Injectable()
export class TentativasService {
  private readonly logger = new Logger('Tentativas');
  private readonly registros = new Map<string, Registro>();

  /**
   * Executa a verificação de senha dentro do limite. `verificar` devolve null quando a senha está errada.
   * A tentativa é contada ANTES de verificar, para que requisições simultâneas não furem o limite.
   */
  async executar<T>(
    chave: string,
    verificar: () => Promise<T | null>,
    motivo = 'Muitas tentativas com senha incorreta',
  ): Promise<T | null> {
    this.contar(chave, motivo);
    try {
      const resultado = await verificar();
      if (resultado !== null) this.registros.delete(chave);
      else if (this.registros.get(chave)?.tentativas === MAX_TENTATIVAS) this.logger.warn(`Bloqueado por 15 min: ${chave}`);
      return resultado;
    } catch (erro) {
      // Falha que não é senha errada (ex.: banco fora do ar) não conta contra o usuário
      const registro = this.registros.get(chave);
      if (registro) registro.tentativas = Math.max(0, registro.tentativas - 1);
      throw erro;
    }
  }

  private contar(chave: string, motivo: string) {
    const agora = Date.now();
    if (this.registros.size >= LIMPEZA_A_CADA) this.removerExpirados(agora);

    const atual = this.registros.get(chave);
    const registro = atual && atual.expiraEm > agora ? atual : { tentativas: 0, expiraEm: 0 };

    if (registro.tentativas >= MAX_TENTATIVAS) {
      const minutos = Math.ceil((registro.expiraEm - agora) / 60_000);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `${motivo}. Tente novamente em ${minutos} minuto${minutos === 1 ? '' : 's'}.`,
          error: 'Too Many Requests',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    registro.tentativas++;
    registro.expiraEm = agora + BLOQUEIO_MS;
    this.registros.set(chave, registro);
  }

  private removerExpirados(agora: number) {
    for (const [chave, registro] of this.registros) if (registro.expiraEm <= agora) this.registros.delete(chave);
  }
}
