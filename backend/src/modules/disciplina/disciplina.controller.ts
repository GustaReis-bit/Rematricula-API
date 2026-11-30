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
import { Disciplina } from './disciplina.entity';
import { DisciplinaService } from './disciplina.service';
import { CreateDisciplinaDto, FiltroDisciplinaDto, UpdateDisciplinaDto } from './dto/create-disciplina.dto';

@ApiTags('Disciplinas')
@ApiAuth()
@Controller('disciplinas')
export class DisciplinaController {
  constructor(private readonly service: DisciplinaService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Cria uma disciplina (admin)' })
  @ApiCreatedResponse({ type: Disciplina })
  @ApiNotFoundResponse({ description: 'Curso não encontrado' })
  @ApiConflictResponse({ description: 'Código já cadastrado' })
  create(@Body() dto: CreateDisciplinaDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista as disciplinas (filtro opcional por curso)' })
  @ApiOkResponse({ type: [Disciplina] })
  findAll(@Query() filtro: FiltroDisciplinaDto) {
    return this.service.findAll(filtro);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca uma disciplina (com curso e pré-requisitos)' })
  @ApiOkResponse({ type: Disciplina })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualiza uma disciplina (admin)' })
  @ApiOkResponse({ type: Disciplina })
  @ApiNotFoundResponse()
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDisciplinaDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove uma disciplina sem turmas (admin)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Disciplina possui turmas' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
