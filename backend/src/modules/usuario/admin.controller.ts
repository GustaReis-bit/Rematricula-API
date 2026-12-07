import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CreateAdminDto } from './dto/create-admin.dto';
import { Usuario } from './usuario.entity';
import { UsuarioService } from './usuario.service';

@ApiTags('Admins')
@ApiAuth()
@Roles(Role.ADMIN)
@Controller('admins')
export class AdminController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post()
  @ApiOperation({ summary: 'Cadastra um novo administrador (somente admin)' })
  @ApiCreatedResponse({ type: Usuario })
  @ApiConflictResponse({ description: 'E-mail já cadastrado' })
  create(@Body() dto: CreateAdminDto) {
    return this.usuarioService.create({ ...dto, role: Role.ADMIN });
  }

  @Get()
  @ApiOperation({ summary: 'Lista os administradores (somente admin)' })
  @ApiOkResponse({ type: [Usuario] })
  findAll() {
    return this.usuarioService.findAdmins();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove um administrador (somente admin)',
    description: 'Não remove a própria conta nem o último administrador. O acesso do removido acaba na hora.',
  })
  @ApiNoContentResponse({ description: 'Administrador removido' })
  @ApiBadRequestResponse({ description: 'Tentou remover a própria conta' })
  @ApiNotFoundResponse({ description: 'Não existe administrador com este id' })
  @ApiConflictResponse({ description: 'É o último administrador' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.usuarioService.removerAdmin(id, user.id);
  }
}
