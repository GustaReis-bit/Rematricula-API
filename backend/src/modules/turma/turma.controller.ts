import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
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
import { CreateTurmaDto, FiltroTurmaDto, UpdateTurmaDto } from './dto/create-turma.dto';
import { Turma } from './turma.entity';
import { TurmaService } from './turma.service';

@ApiTags('Turmas')
@ApiAuth()
@Controller('turmas')
export class TurmaController {
  constructor(private readonly service: TurmaService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Cria uma turma (admin)' })
  @ApiCreatedResponse({ type: Turma })
  @ApiBadRequestResponse({ description: 'Dados ou horário inválidos' })
  @ApiNotFoundResponse({ description: 'Disciplina não encontrada' })
  create(@Body() dto: CreateTurmaDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista turmas com vagas disponíveis (filtros: período, disciplina, curso)' })
  @ApiOkResponse({ type: [Turma] })
  findAll(@Query() filtro: FiltroTurmaDto) {
    return this.service.findAll(filtro);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca uma turma' })
  @ApiOkResponse({ type: Turma })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualiza uma turma (admin)' })
  @ApiOkResponse({ type: Turma })
  @ApiNotFoundResponse()
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTurmaDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove uma turma sem matrículas (admin)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Turma possui matrículas' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
