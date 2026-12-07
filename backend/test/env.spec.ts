import { origensPermitidas, validateEnv } from '../src/config/env.validation';

const base = { DATABASE_URL: 'postgres://banco', JWT_SECRET: 'x'.repeat(32) };
const producao = { ...base, NODE_ENV: 'production', CORS_ORIGIN: 'https://site.teste' };

describe('Variáveis de ambiente', () => {
  it('em desenvolvimento, bastam o banco e o segredo', () => {
    expect(() => validateEnv(base)).not.toThrow();
    expect(() => validateEnv({ ...base, CORS_ORIGIN: '*', ADMIN_PASSWORD: 'Admin@12345' })).not.toThrow();
  });

  it.each([undefined, '', '*', 'https://site.teste,*'])('em produção, recusa CORS_ORIGIN = %p', (CORS_ORIGIN) => {
    expect(() => validateEnv({ ...producao, CORS_ORIGIN })).toThrow('CORS_ORIGIN');
  });

  it('em produção, recusa a senha de admin do exemplo, mas aceita não definir nenhuma', () => {
    expect(() => validateEnv({ ...producao, ADMIN_PASSWORD: 'Admin@12345' })).toThrow('senha de exemplo');
    expect(() => validateEnv({ ...producao, ADMIN_PASSWORD: 'curta-123' })).toThrow('12 caracteres');
    expect(() => validateEnv({ ...producao, ADMIN_PASSWORD: 'uma-senha-bem-longa' })).not.toThrow();
    expect(() => validateEnv(producao)).not.toThrow();
  });

  it.each(['true', '-1', '1.5', ''])('recusa TRUST_PROXY = %p', (TRUST_PROXY) => {
    expect(() => validateEnv({ ...base, TRUST_PROXY })).toThrow('TRUST_PROXY');
  });

  it('CLIENT_IP_HEADER só aceita um nome de cabeçalho', () => {
    expect(() => validateEnv({ ...base, CLIENT_IP_HEADER: 'cf-connecting-ip' })).not.toThrow();
    expect(() => validateEnv({ ...base, CLIENT_IP_HEADER: 'x: y' })).toThrow('CLIENT_IP_HEADER');
  });

  it('CORS_ORIGIN aceita vários endereços e ignora a barra final', () => {
    expect(origensPermitidas('https://a.com/, https://b.com')).toEqual(['https://a.com', 'https://b.com']);
    expect(origensPermitidas()).toBe('*');
  });
});
