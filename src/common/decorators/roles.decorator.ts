import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles';

/**
 * Restringe a rota aos papéis informados e já documenta o 403 no Swagger.
 * Sem @Roles, qualquer usuário autenticado acessa.
 */
export const Roles = (...roles: Role[]) =>
  applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    ApiForbiddenResponse({ description: `Permitido apenas para: ${roles.join(', ')}`, type: ErrorResponseDto }),
  );
