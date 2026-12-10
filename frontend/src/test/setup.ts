import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Desmonta o que cada teste de tela renderizou, para um não interferir no outro
afterEach(() => cleanup())
