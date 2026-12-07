/**
 * Senhas que aparecem no .env.example, no README e nos dados de demonstração (npm run seed:demo).
 * Qualquer pessoa que leia o repositório as conhece: em produção, quem entra com uma delas
 * só consegue trocar a senha (ver TrocaDeSenhaGuard).
 */
export const SENHAS_DE_EXEMPLO = ['Admin@12345', 'Aluno@12345'] as const;

export const ehSenhaDeExemplo = (senha: string) => (SENHAS_DE_EXEMPLO as readonly string[]).includes(senha);
