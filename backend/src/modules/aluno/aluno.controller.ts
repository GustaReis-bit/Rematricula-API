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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { Aluno } from './aluno.entity';
import { AlunoService } from './aluno.service';
import { CreateAlunoDto, FiltroAlunoDto, PaginaDeAlunosDto, UpdateAlunoDto } from './dto/create-aluno.dto';

@ApiTags('Alunos')
@ApiAuth()
@Controller('alunos')
export class AlunoController {
  constructor(private readonly service: AlunoService) {}

  @Get('me')
  @Roles(Role.ALUNO)
  @ApiOperation({ summary: 'Dados do aluno autenticado (aluno)' })
  @ApiOkResponse({ type: Aluno })
  me(@CurrentUser() user: AuthUser) {
    return this.service.findOne(user.alunoId!);
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Cadastra um aluno e seu acesso (admin)' })
  @ApiCreatedResponse({ type: Aluno })
  @ApiConflictResponse({ description: 'E-mail ou RA já cadastrado' })
  @ApiNotFoundResponse({ description: 'Curso não encontrado' })
  create(@Body() dto: CreateAlunoDto) {
    return this.service.create(dto);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Lista os alunos, paginada, com busca por nome, e-mail ou RA (admin)' })
  @ApiOkResponse({ type: PaginaDeAlunosDto })
  findAll(@Query() filtro: FiltroAlunoDto) {
    return this.service.findAll(filtro);
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Busca um aluno (admin)' })
  @ApiOkResponse({ type: Aluno })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualiza um aluno (admin)' })
  @ApiOkResponse({ type: Aluno })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'E-mail ou RA já cadastrado' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAlunoDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um aluno, seu acesso e suas matrículas (admin)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
