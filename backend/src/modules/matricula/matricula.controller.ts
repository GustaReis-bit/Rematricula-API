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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { AtualizarSituacaoDto, CreateMatriculaDto, FiltroMatriculaDto } from './dto/matricula.dto';
import { Matricula } from './matricula.entity';
import { MatriculaService } from './matricula.service';

@ApiTags('Matrículas')
@ApiAuth()
@Controller('matriculas')
export class MatriculaController {
  constructor(private readonly service: MatriculaService) {}

  @Post()
  @Roles(Role.ALUNO)
  @ApiOperation({
    summary: 'Aluno se matricula em uma turma (aluno)',
    description:
      'Valida: período atual e janela de rematrícula, curso do aluno, aprovação prévia, matrícula duplicada, ' +
      'pré-requisitos, vagas e choque de horário.',
  })
  @ApiCreatedResponse({ type: Matricula })
  @ApiBadRequestResponse({ description: 'Rematrícula fechada, pré-requisitos pendentes ou disciplina de outro curso' })
  @ApiConflictResponse({ description: 'Já matriculado/aprovado, sem vagas ou choque de horário' })
  @ApiNotFoundResponse({ description: 'Turma não encontrada' })
  matricular(@Body() dto: CreateMatriculaDto, @CurrentUser() user: AuthUser) {
    return this.service.matricular(user.alunoId!, dto.turmaId);
  }

  @Get('me')
  @Roles(Role.ALUNO)
  @ApiOperation({ summary: 'Histórico de matrículas do aluno autenticado (aluno)' })
  @ApiOkResponse({ type: [Matricula] })
  minhas(@CurrentUser() user: AuthUser) {
    return this.service.findDoAluno(user.alunoId!);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Lista matrículas com filtros (admin)' })
  @ApiOkResponse({ type: [Matricula] })
  findAll(@Query() filtro: FiltroMatriculaDto) {
    return this.service.findAll(filtro);
  }

  @Patch(':id/situacao')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Lança o resultado da matrícula: APROVADO, REPROVADO ou MATRICULADO (admin)' })
  @ApiOkResponse({ type: Matricula })
  @ApiNotFoundResponse()
  atualizarSituacao(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarSituacaoDto) {
    return this.service.atualizarSituacao(id, dto.situacao);
  }

  @Delete(':id')
  @Roles(Role.ALUNO, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancela uma matrícula em curso (aluno: só as próprias e com a rematrícula aberta; admin: qualquer uma)' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Matrícula já finalizada (aprovado/reprovado)' })
  @ApiNotFoundResponse()
  cancelar(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.service.cancelar(id, user);
  }
}
