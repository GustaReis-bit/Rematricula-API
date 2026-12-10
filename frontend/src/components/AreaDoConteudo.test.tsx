// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Link, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AreaDoConteudo, PularParaConteudo } from './AreaDoConteudo'

function Site() {
  return (
    <MemoryRouter initialEntries={['/a']}>
      <PularParaConteudo />
      <nav>
        <Link to="/b">Ir para B</Link>
      </nav>
      <Routes>
        <Route element={<AreaDoConteudo />}>
          <Route path="/a" element={<h1>Página A</h1>} />
          <Route path="/b" element={<h1>Página B</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('AreaDoConteudo', () => {
  it('ao abrir o site, o foco não é roubado: o primeiro Tab chega no "Pular para o conteúdo"', async () => {
    render(<Site />)
    expect(document.activeElement).toBe(document.body)
    await userEvent.tab()
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Pular para o conteúdo' }))
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' }).getAttribute('href')).toBe('#conteudo')
  })

  it('ao trocar de página pelo menu, o foco vai para o conteúdo novo', async () => {
    render(<Site />)
    await userEvent.click(screen.getByRole('link', { name: 'Ir para B' }))
    expect(await screen.findByRole('heading', { name: 'Página B' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('main'))
    expect(screen.getByRole('main').id).toBe('conteudo')
  })
})
