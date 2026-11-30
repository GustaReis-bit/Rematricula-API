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

  return config;
}
