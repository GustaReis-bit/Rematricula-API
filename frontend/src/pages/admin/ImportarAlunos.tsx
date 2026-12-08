import { AlertTriangle, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Tabela, Td } from '../../components/Tabela'
import { Button } from '../../components/ui'
import { useAcao, useCursos } from '../../hooks/useAdmin'
import { api, ApiError } from '../../lib/api'
import { baixarCsv } from '../../lib/csv'
import { alunosDaPlanilha, modeloDePlanilha, type LinhaAluno } from '../../lib/planilha'

interface ErroDeLinha {
  linha: number
  mensagem: string
}

const LIMITE = 1000
const NA_PREVIA = 8

/**
 * Importa alunos de um CSV: lê o arquivo no navegador, mostra uma prévia e envia tudo de uma vez.
 * A API confere tudo de novo e importa tudo ou nada; os erros voltam com o número da linha.
 */
export function ImportarAlunos({ onFechar }: { onFechar: () => void }) {
  const cursos = useCursos()
  const [arquivo, setArquivo] = useState<string | null>(null)
  const [alunos, setAlunos] = useState<LinhaAluno[]>([])
  const [erroArquivo, setErroArquivo] = useState<string | null>(null)
  const [enviarConvite, setEnviarConvite] = useState(true)

  const importar = useAcao(
    () => api<{ importados: number; convites: number }>('/alunos/importar', { method: 'POST', body: { alunos, enviarConvite } }),
    {
      sucesso: () =>
        `${alunos.length} aluno${alunos.length === 1 ? '' : 's'} importado${alunos.length === 1 ? '' : 's'}` +
        (enviarConvite ? '. Os convites estão sendo enviados por e-mail.' : ''),
      invalida: ['alunos'],
    },
  )
  const errosDaApi = (importar.error instanceof ApiError && (importar.error.corpo as { erros?: ErroDeLinha[] })?.erros) || []

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const escolhido = e.target.files?.[0]
    importar.reset()
    setAlunos([])
    setErroArquivo(null)
    setArquivo(escolhido?.name ?? null)
    if (!escolhido) return
    const lido = alunosDaPlanilha(await escolhido.text())
    if ('erro' in lido) setErroArquivo(lido.erro)
    else if (lido.alunos.length > LIMITE) setErroArquivo(`A planilha tem ${lido.alunos.length} alunos. Importe no máximo ${LIMITE} por vez.`)
    else setAlunos(lido.alunos)
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2 text-sm text-slate-600">
        <p>
          Use um arquivo <strong>.csv</strong> com as colunas <strong>Nome</strong>, <strong>E-mail</strong>, <strong>RA</strong>{' '}
          e <strong>Curso</strong> (a sigla, ex.: {cursos.data?.map((c) => c.sigla).join(', ') || 'ES'}). No Excel, salve como
          "CSV (separado por ponto e vírgula)".
        </p>
        <button
          type="button"
          onClick={() => baixarCsv('modelo-alunos.csv', modeloDePlanilha(cursos.data?.[0]?.sigla))}
          className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline dark:text-brand-300"
        >
          <Download className="size-4" aria-hidden />
          Baixar o modelo
        </button>
      </div>

      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-6 py-6 text-center hover:border-brand-400 focus-within:border-brand-500">
        <FileSpreadsheet className="size-8 text-slate-400" aria-hidden />
        <span className="text-sm font-medium text-slate-700">{arquivo ?? 'Escolher a planilha'}</span>
        <span className="text-xs text-slate-500">{arquivo ? 'Clique para trocar o arquivo' : `Até ${LIMITE} alunos por vez`}</span>
        <input type="file" accept=".csv,text/csv" onChange={escolher} className="sr-only" />
      </label>

      {erroArquivo && <Alerta>{erroArquivo}</Alerta>}

      {alunos.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            <strong className="text-slate-900">{alunos.length}</strong> aluno{alunos.length === 1 ? '' : 's'} na planilha
            {alunos.length > NA_PREVIA && ` (mostrando os ${NA_PREVIA} primeiros)`}:
          </p>
          <Tabela colunas={['Linha', 'Nome', 'E-mail', 'RA', 'Curso']}>
            {alunos.slice(0, NA_PREVIA).map((a, i) => (
              <tr key={i}>
                <Td className="text-slate-500">{i + 2}</Td>
                <Td>{a.nome}</Td>
                <Td className="text-slate-600">{a.email}</Td>
                <Td className="text-slate-600">{a.ra}</Td>
                <Td className="text-slate-600">{a.curso}</Td>
              </tr>
            ))}
          </Tabela>
        </div>
      )}

      {importar.error && (
        <Alerta>
          <p className="font-medium">{importar.error.message}</p>
          {errosDaApi.length > 0 && (
            <ul className="mt-2 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5">
              {errosDaApi.map((e, i) => (
                <li key={i}>
                  Linha {e.linha}: {e.mensagem}
                </li>
              ))}
            </ul>
          )}
        </Alerta>
      )}

      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={enviarConvite}
          onChange={(e) => setEnviarConvite(e.target.checked)}
          className="mt-0.5 size-4 rounded border-slate-300 text-brand-700"
        />
        <span>
          Enviar a cada aluno um e-mail para criar a senha
          <span className="block text-xs text-slate-500">
            O link vale por 7 dias. Sem o convite, o aluno cria a senha por "Esqueci minha senha" na tela de login.
          </span>
        </span>
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variante="secondary" onClick={onFechar}>
          Cancelar
        </Button>
        <Button
          icone={Upload}
          disabled={alunos.length === 0}
          carregando={importar.isPending}
          onClick={() => importar.mutate(undefined, { onSuccess: onFechar })}
        >
          {alunos.length > 0 ? `Importar ${alunos.length} aluno${alunos.length === 1 ? '' : 's'}` : 'Importar'}
        </Button>
      </div>
    </div>
  )
}

function Alerta({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  )
}
