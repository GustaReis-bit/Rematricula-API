import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { CreatePreRequisitoDto, FiltroPreRequisitoDto } from './dto/create-prerequisito.dto';
import { PreRequisito } from './prerequisito.entity';
import { PreRequisitoService } from './prerequisito.service';

@ApiTags('Pré-requisitos')
@ApiAuth()
@Controller('prerequisitos')
export class PreRequisitoController {
  constructor(private readonly service: PreRequisitoService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Define que uma disciplina exige outra como pré-requisito (admin)' })
  @ApiCreatedResponse({ type: PreRequisito })
  @ApiBadRequestResponse({ description: 'Auto-referência ou ciclo de pré-requisitos' })
  @ApiNotFoundResponse({ description: 'Disciplina não encontrada' })
  @ApiConflictResponse({ description: 'Pré-requisito já cadastrado' })
  create(@Body() dto: CreatePreRequisitoDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista os pré-requisitos (filtro opcional por disciplina)' })
  @ApiOkResponse({ type: [PreRequisito] })
  findAll(@Query() filtro: FiltroPreRequisitoDto) {
    return this.service.findAll(filtro);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um pré-requisito (admin)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
