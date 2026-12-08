import type { Email } from '../email/email.service';
import { escapar, moldura } from '../email/html';

/** E-mail com o link para criar uma senha nova. */
export function emailDeRedefinicao(nome: string, para: string, link: string, validadeMinutos: number): Email {
  const primeiroNome = nome.split(' ')[0];
  const texto = [
    `Olá, ${primeiroNome}!`,
    '',
    'Recebemos um pedido para redefinir a sua senha na Rematrícula. Para criar uma senha nova, abra o link:',
    link,
    '',
    `O link vale por ${validadeMinutos} minutos e só pode ser usado uma vez.`,
    'Se não foi você quem pediu, ignore este e-mail: a sua senha continua a mesma.',
    '',
    'Este é um aviso automático do sistema de Rematrícula.',
  ].join('\n');

  const html = moldura(`<p>Olá, ${escapar(primeiroNome)}!</p>
  <p>Recebemos um pedido para redefinir a sua senha na Rematrícula.</p>
  <p><a href="${escapar(link)}" style="display: inline-block; background: #234075; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600">Criar uma senha nova</a></p>
  <p>O link vale por ${validadeMinutos} minutos e só pode ser usado uma vez.</p>
  <p>Se não foi você quem pediu, ignore este e-mail: a sua senha continua a mesma.</p>`);

  return { para, assunto: 'Redefinição de senha', texto, html };
}

/** Convite para quem foi cadastrado pela planilha criar a própria senha. */
export function emailDeConvite(nome: string, para: string, link: string, validadeDias: number): Email {
  const primeiroNome = nome.split(' ')[0];
  const texto = [
    `Olá, ${primeiroNome}!`,
    '',
    'A secretaria criou o seu acesso ao sistema de Rematrícula. Para entrar, crie a sua senha pelo link:',
    link,
    '',
    `O link vale por ${validadeDias} dias. Depois disso, use "Esqueci minha senha" na tela de login.`,
    `Para entrar, use este e-mail: ${para}`,
    '',
    'Este é um aviso automático do sistema de Rematrícula.',
  ].join('\n');

  const html = moldura(`<p>Olá, ${escapar(primeiroNome)}!</p>
  <p>A secretaria criou o seu acesso ao sistema de Rematrícula. Para entrar, crie a sua senha:</p>
  <p><a href="${escapar(link)}" style="display: inline-block; background: #234075; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600">Criar a minha senha</a></p>
  <p>O link vale por ${validadeDias} dias. Depois disso, use "Esqueci minha senha" na tela de login.</p>
  <p>Para entrar, use este e-mail: <strong>${escapar(para)}</strong></p>`);

  return { para, assunto: 'Seu acesso à Rematrícula', texto, html };
}
