import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { Aluno } from '../aluno/aluno.entity';
import { Turma } from '../turma/turma.entity';
import { CreateMatriculaDto } from './dto/matricula.dto';
import { MatriculaService } from './matricula.service';

class PosicaoNaEsperaDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: () => Turma })
  turma: Turma;

  @ApiProperty()
  criadoEm: Date;

  @ApiProperty({ example: 1, description: '1 = o próximo a ganhar a vaga' })
  posicao: number;
}

class EsperaNaTurmaDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: () => Aluno })
  aluno: Aluno;

  @ApiProperty()
  criadoEm: Date;

  @ApiProperty({ example: 1 })
  posicao: number;
}

@ApiTags('Lista de espera')
@ApiAuth()
@Controller('lista-espera')
export class ListaEsperaController {
  constructor(private readonly service: MatriculaService) {}

  @Post()
  @Roles(Role.ALUNO)
  @ApiOperation({
    summary: 'Entra na lista de espera de uma turma lotada (aluno)',
    description:
      'Vale só com a rematrícula aberta e se o aluno cumprir as outras regras da matrícula. ' +
      'Quando abrir uma vaga, o primeiro da fila que ainda puder cursar a turma é matriculado automaticamente e avisado por e-mail.',
  })
  @ApiCreatedResponse({ type: PosicaoNaEsperaDto })
  @ApiBadRequestResponse({ description: 'Rematrícula fechada, pré-requisitos pendentes ou disciplina de outro curso' })
  @ApiConflictResponse({ description: 'A turma ainda tem vagas, o aluno já está na fila, ou outra regra impede' })
  @ApiNotFoundResponse({ description: 'Turma não encontrada' })
  entrar(@Body() dto: CreateMatriculaDto, @CurrentUser() user: AuthUser) {
    return this.service.entrarNaEspera(user.alunoId!, dto.turmaId);
  }

  @Get('me')
  @Roles(Role.ALUNO)
  @ApiOperation({ summary: 'Filas em que o aluno está, com a posição em cada uma (aluno)' })
  @ApiOkResponse({ type: [PosicaoNaEsperaDto] })
  minhas(@CurrentUser() user: AuthUser) {
    return this.service.minhasEsperas(user.alunoId!);
  }

  @Delete(':turmaId')
  @Roles(Role.ALUNO)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sai da lista de espera de uma turma (aluno)' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'O aluno não está na fila desta turma' })
  sair(@Param('turmaId', ParseIntPipe) turmaId: number, @CurrentUser() user: AuthUser) {
    return this.service.sairDaEspera(user.alunoId!, turmaId);
  }

  @Get('turma/:turmaId')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Fila de uma turma, na ordem em que as vagas serão oferecidas (admin)' })
  @ApiOkResponse({ type: [EsperaNaTurmaDto] })
  daTurma(@Param('turmaId', ParseIntPipe) turmaId: number) {
    return this.service.filaDaTurma(turmaId);
  }
}
