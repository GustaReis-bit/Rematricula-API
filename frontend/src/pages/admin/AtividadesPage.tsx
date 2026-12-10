import { History, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Cabecalho } from '../../components/Cabecalho'
import { Paginacao } from '../../components/Paginacao'
import { Tabela, Td } from '../../components/Tabela'
import { Badge, Card, Carregando, Erro, Vazio } from '../../components/ui'
import { useAuditoria } from '../../hooks/useAdmin'
import { useAtrasado } from '../../hooks/useAtrasado'
import { AREAS, camposEnviados, descrever, type Area, type RegistroDeAuditoria } from '../../lib/auditoria'
import { classeInput } from '../../lib/estilos'
import { dataHora } from '../../lib/format'
import { lerPagina } from '../../lib/paginacao'

export function AtividadesPage() {
  // Filtros e página ficam na URL, como na lista de alunos
  const [params, setParams] = useSearchParams()
  const area = (params.get('area') ?? '') as Area | ''
  const pagina = lerPagina(params.get('pagina'))
  const [busca, setBusca] = useState(params.get('busca') ?? '')
  const buscaAtrasada = useAtrasado(busca.trim())

  /** Muda filtros na URL; mudar um filtro volta para a página 1. */
  const mudar = (novos: Record<string, string | number>) =>
    setParams(
      (atual) => {
        const proximo = new URLSearchParams(atual)
        if (!('pagina' in novos)) proximo.delete('pagina')
        for (const [chave, valor] of Object.entries(novos)) {
          if (valor === '' || (chave === 'pagina' && valor === 1)) proximo.delete(chave)
          else proximo.set(chave, String(valor))
        }
        return proximo
      },
      { replace: true },
    )

  useEffect(() => {
    if (buscaAtrasada !== (params.get('busca') ?? '')) mudar({ busca: buscaAtrasada })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando a busca para de mudar
  }, [buscaAtrasada])

  const atividades = useAuditoria({ busca: params.get('busca') ?? undefined, area: area in AREAS ? area : '', pagina })
  const lista = atividades.data?.itens ?? []
  const filtrando = Boolean(params.get('busca') || area)

  return (
    <div className="space-y-6">
      <Cabecalho titulo="Atividades" descricao="Tudo o que foi alterado no sistema, por quem e quando. Senhas nunca são registradas." />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou e-mail de quem fez"
            aria-label="Buscar por nome ou e-mail de quem fez"
            className={`${classeInput} pl-9`}
          />
        </div>
        <select aria-label="Área" value={area} onChange={(e) => mudar({ area: e.target.value })} className={`${classeInput} sm:w-56`}>
          <option value="">Todas as áreas</option>
          {Object.entries(AREAS).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </select>
      </div>

      {atividades.error ? (
        <Erro mensagem={atividades.error.message} onTentarNovamente={() => atividades.refetch()} />
      ) : atividades.isPending ? (
        <Carregando />
      ) : lista.length === 0 ? (
        <Card>
          <Vazio icone={History} titulo={filtrando ? 'Nenhuma atividade encontrada' : 'Nenhuma atividade registrada'}>
            {filtrando ? 'Tente outra busca ou outra área.' : 'As alterações feitas a partir de agora aparecem aqui.'}
          </Vazio>
        </Card>
      ) : (
        <div className={atividades.isPlaceholderData ? 'space-y-3 opacity-60 transition-opacity' : 'space-y-3'}>
          <Tabela colunas={['Quando', 'Quem', 'O quê']}>
            {lista.map((r) => (
              <Linha key={r.id} registro={r} />
            ))}
          </Tabela>
          {atividades.data && <Paginacao pagina={atividades.data} onMudar={(n) => mudar({ pagina: n })} />}
        </div>
      )}
    </div>
  )
}

function Linha({ registro: r }: { registro: RegistroDeAuditoria }) {
  const { acao, alvo } = descrever(r)
  const campos = camposEnviados(r.detalhes.dados)
  return (
    <tr className="align-top">
      <Td className="whitespace-nowrap text-slate-600">{dataHora(r.criadoEm)}</Td>
      <Td>
        <p className="font-medium text-slate-900">{r.usuarioNome}</p>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          {r.usuarioEmail}
          <Badge tom={r.perfil === 'admin' ? 'marca' : 'neutro'}>{r.perfil === 'admin' ? 'Admin' : 'Aluno'}</Badge>
        </p>
      </Td>
      <Td>
        <p className="text-slate-900">
          {acao}
          {alvo && <span className="font-medium"> {alvo}</span>}
        </p>
        {campos.length > 0 && (
          <details className="mt-1 text-xs text-slate-500">
            <summary className="cursor-pointer select-none hover:text-slate-700">Dados enviados</summary>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              {campos.map(([campo, valor]) => (
                <div key={campo} className="contents">
                  <dt className="font-mono">{campo}</dt>
                  <dd className="break-all text-slate-700">{valor}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </Td>
    </tr>
  )
}
