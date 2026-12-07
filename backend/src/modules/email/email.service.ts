import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface Email {
  para: string;
  assunto: string;
  texto: string;
  html: string;
}

/**
 * Envia e-mails pela API HTTP do Resend (https://resend.com), sem biblioteca extra.
 * Sem RESEND_API_KEY, não envia nada: o resto da API funciona igual (ex.: na sua máquina e nos testes).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger('Email');

  constructor(private readonly config: ConfigService) {}

  /** Devolve se o e-mail foi aceito. Nunca lança erro: um e-mail que falha não pode quebrar a ação que o gerou. */
  async enviar(email: Email): Promise<boolean> {
    const chave = this.config.get<string>('RESEND_API_KEY');
    if (!chave) return false;

    try {
      const resposta = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: this.config.get<string>('EMAIL_REMETENTE', 'Rematrícula <onboarding@resend.dev>'),
          to: [email.para],
          subject: email.assunto,
          text: email.texto,
          html: email.html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!resposta.ok) {
        this.logger.warn(`Resend recusou o e-mail "${email.assunto}" (${resposta.status}): ${await resposta.text()}`);
        return false;
      }
      return true;
    } catch (erro) {
      this.logger.warn(`Falha ao enviar o e-mail "${email.assunto}": ${(erro as Error).message}`);
      return false;
    }
  }
}
