import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { CreatePeriodoDto, PeriodoAtualDto, UpdatePeriodoDto } from './dto/periodo.dto';
import { PeriodoLetivo } from './periodo-letivo.entity';
import { PeriodoService } from './periodo.service';

const PARAM_CODIGO = { name: 'codigo', example: '2026.1' };

@ApiTags('Períodos letivos')
@ApiAuth()
@Controller('periodos')
export class PeriodoController {
  constructor(private readonly service: PeriodoService) {}

  @Get('atual')
  @ApiOperation({ summary: 'Período da rematrícula e se ela está aberta agora' })
  @ApiOkResponse({ type: PeriodoAtualDto })
  atual() {
    return this.service.atual();
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Cadastra um período e sua janela de rematrícula (admin)' })
  @ApiCreatedResponse({ type: PeriodoLetivo })
  @ApiConflictResponse({ description: 'Período já cadastrado' })
  create(@Body() dto: CreatePeriodoDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista os períodos letivos' })
  @ApiOkResponse({ type: [PeriodoLetivo] })
  findAll() {
    return this.service.findAll();
  }

  @Patch(':codigo')
  @Roles(Role.ADMIN)
  @ApiParam(PARAM_CODIGO)
  @ApiOperation({ summary: 'Altera a janela ou define como período atual (admin)' })
  @ApiOkResponse({ type: PeriodoLetivo })
  @ApiNotFoundResponse()
  update(@Param('codigo') codigo: string, @Body() dto: UpdatePeriodoDto) {
    return this.service.update(codigo, dto);
  }

  @Delete(':codigo')
  @Roles(Role.ADMIN)
  @ApiParam(PARAM_CODIGO)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um período sem turmas (admin)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Período possui turmas' })
  remove(@Param('codigo') codigo: string) {
    return this.service.remove(codigo);
  }
}
