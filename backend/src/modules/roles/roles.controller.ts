import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, UseGuards, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { AssignRoleToUserDto } from './dto/assign-role-to-user.dto';
import { RemoveRoleFromUserDto } from './dto/remove-role-from-user.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User, UserType } from '../../entities/user.entity';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Criar um novo role' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Role criado com sucesso' })
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.create(createRoleDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar todos os roles' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de roles' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar role por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Role encontrado' })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(+id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Role atualizado com sucesso' })
  update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.rolesService.update(+id, updateRoleDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Deletar role' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Role deletado com sucesso' })
  remove(@Param('id') id: string) {
    return this.rolesService.remove(+id);
  }

  // Endpoints para gerenciar associações user-role
  @Post('assign-user')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atribuir role a um usuário' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Role atribuído com sucesso' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Usuário já possui este role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Usuário ou role não encontrado' })
  assignRoleToUser(@Body() assignRoleDto: AssignRoleToUserDto, @GetUser() user: User) {
    return this.rolesService.assignRoleToUser(assignRoleDto, user);
  }

  @Delete('remove-user')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Remover role de um usuário' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Role removido com sucesso' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Associação usuário-role não encontrada' })
  removeRoleFromUser(@Body() removeRoleDto: RemoveRoleFromUserDto) {
    return this.rolesService.removeRoleFromUser(removeRoleDto);
  }

  @Get('user/:userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar roles de um usuário' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de roles do usuário' })
  getUserRoles(@Param('userId') userId: string) {
    return this.rolesService.getUserRoles(+userId);
  }

  @Get(':id/users')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar usuários com um role específico' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de usuários com o role' })
  getRoleUsers(@Param('id') id: string) {
    return this.rolesService.getRoleUsers(+id);
  }

  @Put(':id/permissions')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Editar permissões de um role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Permissões do role atualizadas com sucesso' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Role não encontrado' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dados inválidos' })
  updateRolePermissions(
    @Param('id') id: string,
    @Body() updateRolePermissionsDto: UpdateRolePermissionsDto,
    @GetUser() user: User
  ) {
    return this.rolesService.updateRolePermissions(+id, updateRolePermissionsDto, user);
  }
}
