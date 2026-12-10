// Endereços usados pelos testes e2e: portas próprias, para não brigar com a API e o site de desenvolvimento.
export const API = 'http://127.0.0.1:3200'
export const SITE = 'http://127.0.0.1:5200'
/** Responde só depois que a API subiu e os dados de demonstração foram cadastrados. */
export const PRONTO = 'http://127.0.0.1:3299'
export const BANCO = process.env.E2E_DATABASE_URL ?? 'postgres://postgres:test@127.0.0.1:55433/rematricula_e2e'
