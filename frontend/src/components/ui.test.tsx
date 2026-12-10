// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Trash2 } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { BotaoConfirmar, Button, Carregando, Erro } from './ui'

describe('Button', () => {
  it('só com ícone, o title vira o nome lido pelo leitor de tela', () => {
    render(<Button icone={Trash2} title="Excluir" />)
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeTruthy()
  })

  it('carregando, fica desabilitado', () => {
    render(<Button carregando>Salvar</Button>)
    expect((screen.getByRole('button', { name: 'Salvar' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('BotaoConfirmar', () => {
  it('pede confirmação antes de agir; "Não" desiste', async () => {
    const onConfirmar = vi.fn()
    const usuario = userEvent.setup()
    render(<BotaoConfirmar rotulo="Excluir" pergunta="Excluir curso?" onConfirmar={onConfirmar} />)

    await usuario.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(screen.getByText('Excluir curso?')).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Não' }))
    expect(onConfirmar).not.toHaveBeenCalled()

    await usuario.click(screen.getByRole('button', { name: 'Excluir' }))
    await usuario.click(screen.getByRole('button', { name: 'Sim' }))
    expect(onConfirmar).toHaveBeenCalledOnce()
  })

  it('sem rótulo (só a lixeira), a pergunta é o nome do botão', () => {
    render(<BotaoConfirmar rotulo="" icone={Trash2} pergunta="Excluir aluno e matrículas?" onConfirmar={() => {}} />)
    expect(screen.getByRole('button', { name: 'Excluir aluno e matrículas?' })).toBeTruthy()
  })
})

describe('avisos de estado', () => {
  it('"Carregando" é anunciado como status, e o erro como alerta com "Tentar novamente"', async () => {
    const tentar = vi.fn()
    render(
      <>
        <Carregando />
        <Erro mensagem="Sem conexão com a API" onTentarNovamente={tentar} />
      </>,
    )
    expect(screen.getByRole('status').textContent).toContain('Carregando')
    expect(screen.getByRole('alert').textContent).toContain('Sem conexão com a API')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(tentar).toHaveBeenCalledOnce()
  })
})
