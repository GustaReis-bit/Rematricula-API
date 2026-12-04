import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const toast = vi.hoisted(() => ({ loading: vi.fn(() => 'aviso'), dismiss: vi.fn() }))
vi.mock('sonner', () => ({ toast }))

describe('acordarApi', () => {
  const fetchFalso = vi.fn()
  let acordar: typeof import('./acordar')

  beforeEach(async () => {
    vi.useFakeTimers()
    vi.resetModules()
    vi.clearAllMocks()
    fetchFalso.mockReset()
    vi.stubGlobal('fetch', fetchFalso)
    vi.stubGlobal('navigator', { onLine: true })
    acordar = await import('./acordar')
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('com a API no ar, não mostra aviso nem pergunta de novo', async () => {
    fetchFalso.mockResolvedValue({ ok: true })
    expect(await acordar.acordarApi('http://api')).toBe(true)
    expect(await acordar.acordarApi('http://api')).toBe(true)
    expect(fetchFalso).toHaveBeenCalledExactlyOnceWith('http://api/status', expect.anything())
    expect(toast.loading).not.toHaveBeenCalled()
  })

  it('insiste até a API acordar, com o aviso na tela só enquanto espera', async () => {
    fetchFalso.mockRejectedValueOnce(new TypeError()).mockResolvedValueOnce({ ok: false }).mockResolvedValue({ ok: true })
    const espera = Promise.all([acordar.acordarApi('http://api'), acordar.acordarApi('http://api')])
    await vi.advanceTimersByTimeAsync(3_500)
    expect(toast.loading).toHaveBeenCalledOnce()
    expect(toast.dismiss).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(await espera).toEqual([true, true])
    expect(fetchFalso).toHaveBeenCalledTimes(3)
    expect(toast.dismiss).toHaveBeenCalledWith('aviso')
  })

  it('verifica de novo depois de muito tempo sem uso', async () => {
    fetchFalso.mockResolvedValue({ ok: true })
    await acordar.acordarApi('http://api')
    vi.advanceTimersByTime(11 * 60_000)
    await acordar.acordarApi('http://api')
    expect(fetchFalso).toHaveBeenCalledTimes(2)
  })

  it('desiste depois de 90 s, e na hora se estiver sem internet', async () => {
    fetchFalso.mockRejectedValue(new TypeError())
    const espera = acordar.acordarApi('http://api')
    await vi.advanceTimersByTimeAsync(95_000)
    expect(await espera).toBe(false)

    vi.stubGlobal('navigator', { onLine: false })
    expect(await acordar.acordarApi('http://api')).toBe(false)
  })
})
