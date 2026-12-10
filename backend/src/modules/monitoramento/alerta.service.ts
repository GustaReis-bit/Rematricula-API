import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { escapar, moldura } from '../email/html';

/** Onde o erro aconteceu: o pedido que o causou (sem corpo nem cabeçalhos, que podem ter senha ou token). */
export interface ContextoDoErro {
  metodo?: string;
  caminho?: string;
}

/** O mesmo tipo de erro avisa no máximo uma vez nesse intervalo; os repetidos só vão para o log. */
const INTERVALO_MS = 15 * 60 * 1000;
/** Teto geral, para uma pane com erros variados não lotar a caixa de entrada. */
const MAXIMO_POR_HORA = 10;

/**
 * Avisa quando algo dá errado de um jeito que ninguém previu: erro 500 ou banco fora do ar.
 * Sempre registra no log (com a pilha). Com ALERTA_EMAIL e RESEND_API_KEY definidos, também manda um e-mail.
 */
@Injectable()
export class AlertaService {
  private readonly logger = new Logger('Alerta');
  private readonly ultimoAviso = new Map<string, number>();
  private avisosNaHora: number[] = [];

  constructor(
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  /** Nunca lança erro e não atrasa a resposta: o e-mail sai em segundo plano. */
  registrar(tipo: 'erro' | 'banco', erro: unknown, contexto: ContextoDoErro = {}) {
    const { nome, mensagem, pilha } = descrever(erro);
    const onde = contexto.metodo ? ` em ${[contexto.metodo, contexto.caminho].filter(Boolean).join(' ')}` : '';
    if (tipo === 'banco') this.logger.warn(`Banco indisponível${onde}: ${mensagem}`);
    else this.logger.error(`${nome}${onde}: ${mensagem}`, pilha);

    const para = this.config.get<string>('ALERTA_EMAIL');
    if (!para || !this.podeAvisar(`${tipo}:${nome}:${mensagem.slice(0, 100)}`)) return;

    const titulo = tipo === 'banco' ? 'Banco de dados indisponível' : `Erro inesperado: ${nome}`;
    const linhas = [
      `${titulo}${onde}`,
      `Mensagem: ${mensagem}`,
      `Quando: ${new Date().toISOString()}`,
      'Avisos repetidos do mesmo erro ficam só no log por 15 minutos.',
    ];
    void this.email
      .enviar({
        para,
        assunto: `[Rematrícula] ${titulo}`.slice(0, 150),
        texto: [...linhas, '', pilha ?? ''].join('\n'),
        html: moldura(
          `<p><strong>${escapar(linhas[0])}</strong></p><p>${escapar(linhas[1])}<br>${escapar(linhas[2])}</p>` +
            (pilha ? `<pre style="font-size: 12px; white-space: pre-wrap">${escapar(pilha)}</pre>` : '') +
            `<p style="font-size: 12px; color: #64748b">${escapar(linhas[3])}</p>`,
        ),
      })
      .catch(() => undefined);
  }

  private podeAvisar(chave: string) {
    const agora = Date.now();
    this.avisosNaHora = this.avisosNaHora.filter((t) => agora - t < 60 * 60 * 1000);
    const ultimo = this.ultimoAviso.get(chave);
    if ((ultimo !== undefined && agora - ultimo < INTERVALO_MS) || this.avisosNaHora.length >= MAXIMO_POR_HORA) return false;
    this.ultimoAviso.set(chave, agora);
    this.avisosNaHora.push(agora);
    return true;
  }
}

function descrever(erro: unknown) {
  if (erro instanceof Error) return { nome: erro.name, mensagem: erro.message, pilha: erro.stack };
  return { nome: 'Erro', mensagem: String(erro), pilha: undefined };
}
