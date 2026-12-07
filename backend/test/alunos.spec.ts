import { Ambiente, SENHA } from './ambiente';

interface Pagina {
  itens: { ra: string; usuario: { nome: string; email: string }; curso: { id: number } }[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}

describe('Lista de alunos (paginação e busca)', () => {
  let amb: Ambiente;
  let cursoA: number;
  let cursoB: number;

  beforeAll(async () => {
    amb = await Ambiente.iniciar();
    cursoA = (await amb.curso()).id;
    cursoB = (await amb.curso()).id;
    const pessoas: [string, string, number][] = [
      ['João Silva', 'R100', cursoA],
      ['Ana Souza', 'R101', cursoA],
      ['Bruno Costa', 'R102', cursoA],
      ['Carla Dias', 'R103', cursoB],
      ['Débora 100% Lima', 'R104', cursoB],
      ['Eduardo_Rocha', 'R105', cursoB],
      ['ÁLVARO MENDES', 'X200', cursoB],
    ];
    for (const [nome, ra, cursoId] of pessoas) {
      await amb.criar('/alunos', { nome, email: `${ra.toLowerCase()}@teste.com`, senha: SENHA, ra, cursoId });
    }
  });
  afterAll(() => amb?.encerrar());

  const listar = async (consulta = '') => (await amb.req('get', `/alunos${consulta}`, amb.admin).expect(200)).body as Pagina;
  const nomes = (p: Pagina) => p.itens.map((a) => a.usuario.nome);

  it('sem parâmetros: primeira página de 20, em ordem de nome, com o total', async () => {
    const p = await listar();
    expect(p).toMatchObject({ total: 7, pagina: 1, porPagina: 20, totalPaginas: 1 });
    expect(nomes(p)).toEqual(['ÁLVARO MENDES', 'Ana Souza', 'Bruno Costa', 'Carla Dias', 'Débora 100% Lima', 'Eduardo_Rocha', 'João Silva']);
  });

  it('as páginas não repetem nem pulam ninguém', async () => {
    const paginas = await Promise.all([1, 2, 3].map((n) => listar(`?porPagina=3&pagina=${n}`)));
    expect(paginas.map((p) => p.itens.length)).toEqual([3, 3, 1]);
    expect(paginas[0].totalPaginas).toBe(3);
    expect(new Set(paginas.flatMap(nomes)).size).toBe(7);

    const depoisDoFim = await listar('?porPagina=3&pagina=9');
    expect(depoisDoFim).toMatchObject({ itens: [], total: 7 });
  });

  it('busca por nome sem ligar para maiúsculas e acentos', async () => {
    expect(nomes(await listar('?busca=joao'))).toEqual(['João Silva']);
    expect(nomes(await listar('?busca=alvaro'))).toEqual(['ÁLVARO MENDES']);
    expect(nomes(await listar('?busca=DEBORA'))).toEqual(['Débora 100% Lima']);
  });

  it('busca por e-mail e por RA', async () => {
    expect(nomes(await listar('?busca=r101%40teste'))).toEqual(['Ana Souza']);
    expect(nomes(await listar('?busca=x200'))).toEqual(['ÁLVARO MENDES']);
  });

  it('% e _ na busca valem como texto, não como curinga', async () => {
    expect(nomes(await listar(`?busca=${encodeURIComponent('100%')}`))).toEqual(['Débora 100% Lima']);
    expect(nomes(await listar('?busca=o_r'))).toEqual(['Eduardo_Rocha']);
  });

  it('combina busca, curso e paginação, e o total respeita os filtros', async () => {
    const p = await listar(`?cursoId=${cursoA}&busca=r10&porPagina=2`);
    expect(p).toMatchObject({ total: 3, totalPaginas: 2 });
    expect(p.itens.every((a) => a.curso.id === cursoA)).toBe(true);
  });

  it('recusa paginação inválida', async () => {
    for (const q of ['?pagina=0', '?porPagina=101', '?pagina=abc', `?busca=${'x'.repeat(101)}`]) {
      await amb.req('get', `/alunos${q}`, amb.admin).expect(400);
    }
  });
});
