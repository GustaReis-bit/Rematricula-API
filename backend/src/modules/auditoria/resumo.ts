/** Campos que nunca vão para o registro, em qualquer nível. */
const SENSIVEL = /senha|password|token|secret/i;
const MAX_ITENS = 20;
const MAX_TEXTO = 200;

/**
 * Copia os dados enviados sem senhas nem códigos de acesso. Listas grandes (ex.: a planilha
 * de importação) viram só a quantidade, e textos longos são cortados.
 */
export function semDadosSensiveis(valor: unknown, profundidade = 0): unknown {
  if (valor === null || valor === undefined) return valor;
  if (typeof valor === 'string') return valor.length > MAX_TEXTO ? `${valor.slice(0, MAX_TEXTO)}…` : valor;
  if (typeof valor !== 'object') return valor;
  if (profundidade > 3) return '…';
  if (Array.isArray(valor)) {
    return valor.length > MAX_ITENS
      ? { quantidade: valor.length }
      : valor.map((item) => semDadosSensiveis(item, profundidade + 1));
  }
  return Object.fromEntries(
    Object.entries(valor)
      .filter(([chave]) => !SENSIVEL.test(chave))
      .map(([chave, v]) => [chave, semDadosSensiveis(v, profundidade + 1)]),
  );
}

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const ler = (o: unknown, caminho: string): unknown =>
  caminho.split('.').reduce<unknown>((atual, chave) => (ehObjeto(atual) ? atual[chave] : undefined), o);

/** O que identifica, para uma pessoa, o registro que a ação criou ou alterou. */
const CAMPOS_DO_RESULTADO: [string, string][] = [
  ['id', 'id'],
  ['codigo', 'codigo'],
  ['sigla', 'sigla'],
  ['nome', 'nome'],
  ['ra', 'ra'],
  ['aluno', 'usuario.nome'],
  ['aluno', 'aluno.usuario.nome'],
  ['disciplina', 'disciplina.codigo'],
  ['disciplina', 'turma.disciplina.codigo'],
  ['turma', 'turma.id'],
  ['professor', 'professor'],
  ['periodoLetivo', 'periodoLetivo'],
  ['situacao', 'situacao'],
  ['importados', 'importados'],
];

/** Resumo da resposta: só os campos que identificam o registro, nunca o objeto inteiro. */
export function resumoDoResultado(resposta: unknown): Objeto | undefined {
  if (!ehObjeto(resposta)) return undefined;
  const resumo: Objeto = {};
  for (const [nome, caminho] of CAMPOS_DO_RESULTADO) {
    const valor = ler(resposta, caminho);
    if (resumo[nome] === undefined && (typeof valor === 'string' || typeof valor === 'number')) resumo[nome] = valor;
  }
  return Object.keys(resumo).length > 0 ? resumo : undefined;
}
