import type { Email } from '../email/email.service';
import { escapar, moldura } from '../email/html';
import type { Matricula } from './matricula.entity';
import { SituacaoMatricula } from './situacao-matricula.enum';

const ROTULO: Record<SituacaoMatricula, string> = {
  [SituacaoMatricula.MATRICULADO]: 'Cursando',
  [SituacaoMatricula.APROVADO]: 'Aprovado',
  [SituacaoMatricula.REPROVADO]: 'Reprovado',
};

/** E-mail avisando o aluno do resultado de uma disciplina. `site` é o endereço do front (para o link). */
export function emailDeResultado(matricula: Matricula, site?: string): Email {
  const { aluno, turma, situacao } = matricula;
  const disciplina = `${turma.disciplina.codigo} · ${turma.disciplina.nome}`;
  const resultado = ROTULO[situacao];
  const primeiroNome = aluno.usuario.nome.split(' ')[0];
  const link = site ? `${site}/aluno/historico` : undefined;

  const texto = [
    `Olá, ${primeiroNome}!`,
    '',
    `Saiu o resultado de ${disciplina} (${turma.periodoLetivo}): ${resultado}.`,
    ...(link ? ['', `Veja o seu histórico: ${link}`] : []),
    '',
    'Este é um aviso automático do sistema de Rematrícula.',
  ].join('\n');

  const cor = situacao === SituacaoMatricula.APROVADO ? '#047857' : '#b91c1c';
  const html = moldura(`<p>Olá, ${escapar(primeiroNome)}!</p>
  <p>Saiu o resultado de <strong>${escapar(disciplina)}</strong> (${escapar(turma.periodoLetivo)}):</p>
  <p style="font-size: 20px; font-weight: 600; color: ${cor}">${resultado}</p>
  ${link ? `<p><a href="${escapar(link)}" style="color: #234075">Ver o meu histórico</a></p>` : ''}`);

  return { para: aluno.usuario.email, assunto: `Resultado em ${turma.disciplina.codigo}: ${resultado}`, texto, html };
}

/** E-mail avisando que abriu uma vaga e o aluno saiu da lista de espera já matriculado. */
export function emailDeVagaNaEspera(matricula: Matricula, site?: string): Email {
  const { aluno, turma } = matricula;
  const disciplina = `${turma.disciplina.codigo} · ${turma.disciplina.nome}`;
  const primeiroNome = aluno.usuario.nome.split(' ')[0];
  const link = site ? `${site}/aluno/rematricula` : undefined;

  const texto = [
    `Olá, ${primeiroNome}!`,
    '',
    `Abriu uma vaga em ${disciplina} (${turma.professor}, ${turma.periodoLetivo}) e você, que estava na lista de espera, já foi matriculado.`,
    'Se não quiser mais a disciplina, cancele a matrícula enquanto a rematrícula estiver aberta.',
    ...(link ? ['', `Veja a sua grade: ${link}`] : []),
    '',
    'Este é um aviso automático do sistema de Rematrícula.',
  ].join('\n');

  const html = moldura(`<p>Olá, ${escapar(primeiroNome)}!</p>
  <p>Abriu uma vaga em <strong>${escapar(disciplina)}</strong> (${escapar(turma.professor)}, ${escapar(turma.periodoLetivo)}) e você, que estava na lista de espera, <strong>já foi matriculado</strong>.</p>
  <p>Se não quiser mais a disciplina, cancele a matrícula enquanto a rematrícula estiver aberta.</p>
  ${link ? `<p><a href="${escapar(link)}" style="color: #234075">Ver a minha grade</a></p>` : ''}`);

  return { para: aluno.usuario.email, assunto: `Vaga liberada: você foi matriculado em ${turma.disciplina.codigo}`, texto, html };
}
