import { BLOQUEIO_MS, MAX_TENTATIVAS, TentativasService } from '../src/modules/auth/tentativas.service';

describe('TentativasService', () => {
  let service: TentativasService;
  const errar = (chave = 'maria') => service.executar(chave, async () => null);
  const acertar = (chave = 'maria') => service.executar(chave, async () => 'ok');
  const bloquear = async () => {
    for (let i = 0; i < MAX_TENTATIVAS; i++) await errar();
  };

  beforeEach(() => {
    jest.useFakeTimers();
    service = new TentativasService();
  });
  afterEach(() => jest.useRealTimers());

  it('bloqueia depois do máximo de erros, mesmo com a senha certa', async () => {
    await bloquear();
    await expect(acertar()).rejects.toMatchObject({ status: 429 });
  });

  it('libera quando o prazo termina, e não antes', async () => {
    await bloquear();
    jest.advanceTimersByTime(BLOQUEIO_MS - 1000);
    await expect(acertar()).rejects.toMatchObject({ status: 429 });
    jest.advanceTimersByTime(1000);
    await expect(acertar()).resolves.toBe('ok');
  });

  it('acertar a senha zera a contagem', async () => {
    for (let i = 0; i < MAX_TENTATIVAS - 1; i++) await errar();
    await acertar();
    for (let i = 0; i < MAX_TENTATIVAS; i++) await expect(errar()).resolves.toBeNull();
  });

  it('conta cada chave separadamente', async () => {
    await bloquear();
    await expect(acertar('joao')).resolves.toBe('ok');
  });

  it('falha do sistema não conta como senha errada', async () => {
    for (let i = 0; i < MAX_TENTATIVAS * 2; i++) {
      await expect(service.executar('maria', () => Promise.reject(new Error('banco fora')))).rejects.toThrow('banco fora');
    }
    await expect(acertar()).resolves.toBe('ok');
  });

  it('tentativas simultâneas não furam o limite', async () => {
    const verificar = jest.fn(async () => null);
    await Promise.allSettled(Array.from({ length: 20 }, () => service.executar('maria', verificar)));
    expect(verificar).toHaveBeenCalledTimes(MAX_TENTATIVAS);
  });
});
