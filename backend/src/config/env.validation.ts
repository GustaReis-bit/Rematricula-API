import { ehSenhaDeExemplo } from '../common/senhas-de-exemplo';

/**
 * Valida as variáveis de ambiente na inicialização.
 * A API não sobe sem as variáveis obrigatórias (falha rápida e clara).
 */
export function validateEnv(config: Record<string, unknown>) {
  const required = ['DATABASE_URL', 'JWT_SECRET'];
  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}. ` +
        'Copie o .env.example para .env e preencha os valores.',
    );
  }

  const secret = String(config.JWT_SECRET);
  if (secret.length < 32) {
    throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres.');
  }

  const proxies = String(config.TRUST_PROXY ?? '0');
  if (!/^\d+$/.test(proxies)) {
    throw new Error('TRUST_PROXY deve ser um número: quantos proxies ficam na frente da API (0 se nenhum).');
  }

  if (config.CLIENT_IP_HEADER && !/^[A-Za-z0-9-]+$/.test(String(config.CLIENT_IP_HEADER))) {
    throw new Error('CLIENT_IP_HEADER deve ser o nome de um cabeçalho, como cf-connecting-ip.');
  }

  if (config.ALERTA_EMAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(config.ALERTA_EMAIL))) {
    throw new Error('ALERTA_EMAIL deve ser um e-mail, para onde vão os avisos de erro da API.');
  }

  if (config.NODE_ENV === 'production') validarProducao(config);

  return config;
}

/** Configurações aceitáveis na sua máquina, mas perigosas em uma API publicada. */
function validarProducao(config: Record<string, unknown>) {
  const origens = origensPermitidas(config.CORS_ORIGIN as string | undefined);
  if (origens === '*' || origens.length === 0) {
    throw new Error('Em produção, CORS_ORIGIN deve ter o endereço do site (ex.: https://meu-site.vercel.app), e não "*".');
  }

  const senha = config.ADMIN_PASSWORD;
  if (senha && ehSenhaDeExemplo(String(senha))) {
    throw new Error('Em produção, ADMIN_PASSWORD não pode ser a senha de exemplo do .env.example (ela é pública).');
  }
  if (senha && String(senha).length < 12) {
    throw new Error('Em produção, ADMIN_PASSWORD deve ter pelo menos 12 caracteres.');
  }
}

/** Lê CORS_ORIGIN: "*" ou endereços separados por vírgula. O navegador envia a origem sem a barra final. */
export function origensPermitidas(valor = '*'): '*' | string[] {
  const origens = valor
    .split(',')
    .map((origem) => origem.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origens.includes('*') ? '*' : origens;
}
