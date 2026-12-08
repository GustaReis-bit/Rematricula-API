import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuditoriaService } from './auditoria.service';
import { FiltroAuditoriaDto, PaginaDeAuditoriaDto } from './dto/filtro-auditoria.dto';

@ApiTags('Auditoria')
@ApiAuth()
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly service: AuditoriaService) {}

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Registro de atividades: quem alterou o quê e quando, do mais recente para o mais antigo (admin)',
    description: 'Filtra por pessoa (`?busca=`) e por área (`?area=matriculas`). Senhas e códigos de acesso nunca são gravados.',
  })
  @ApiOkResponse({ type: PaginaDeAuditoriaDto })
  listar(@Query() filtro: FiltroAuditoriaDto) {
    return this.service.listar(filtro);
  }
}
