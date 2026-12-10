// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

function ComBotao({ onFechar = () => {} }: { onFechar?: () => void }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <Modal
        aberto={aberto}
        titulo="Novo curso"
        onFechar={() => {
          onFechar()
          setAberto(false)
        }}
      >
        <input aria-label="Nome" />
        <button>Salvar</button>
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('fechado, não aparece', () => {
    render(<Modal aberto={false} titulo="X" onFechar={() => {}}>conteúdo</Modal>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('abre com o título como nome e foca o primeiro campo', async () => {
    render(<ComBotao />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog', { name: 'Novo curso' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Nome'))
  })

  it('o Tab dá a volta dentro da janela, nos dois sentidos', async () => {
    const usuario = userEvent.setup()
    render(<ComBotao />)
    await usuario.click(screen.getByRole('button', { name: 'Abrir' }))
    // Ordem dentro da janela: Fechar (X), Nome, Salvar
    await usuario.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Salvar' }))
    await usuario.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fechar' }))
    await usuario.tab({ shift: true })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Salvar' }))
  })

  it('Esc fecha e o foco volta ao botão que abriu', async () => {
    const onFechar = vi.fn()
    const usuario = userEvent.setup()
    render(<ComBotao onFechar={onFechar} />)
    await usuario.click(screen.getByRole('button', { name: 'Abrir' }))
    await usuario.keyboard('{Escape}')
    expect(onFechar).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Abrir' }))
  })
})
