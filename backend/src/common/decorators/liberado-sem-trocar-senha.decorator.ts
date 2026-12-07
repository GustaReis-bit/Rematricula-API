import { SetMetadata } from '@nestjs/common';

export const LIBERADO_SEM_TROCAR_SENHA = 'liberadoSemTrocarSenha';

/** Rota que funciona mesmo antes de a pessoa trocar a senha de exemplo (ex.: a própria troca). */
export const LiberadoSemTrocarSenha = () => SetMetadata(LIBERADO_SEM_TROCAR_SENHA, true);
