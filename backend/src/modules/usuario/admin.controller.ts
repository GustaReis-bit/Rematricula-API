import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiAuth } from '../../common/decorators/api-auth.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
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
}
