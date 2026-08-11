import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { AssignPermissionToRoleDto } from './dto/assign-permission-to-role.dto';
import { RemovePermissionFromRoleDto } from './dto/remove-permission-from-role.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User, UserType } from '../../entities/user.entity';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Criar uma nova permissão' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Permissão criada com sucesso' })
  create(@Body() createPermissionDto: CreatePermissionDto) {
    return this.permissionsService.create(createPermissionDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar todas as permissões' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de permissões' })
  findAll() {
    return this.permissionsService.findAll();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar permissão por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Permissão encontrada' })
  findOne(@Param('id') id: string) {
    return this.permissionsService.findOne(+id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar permissão' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Permissão atualizada com sucesso' })
  update(@Param('id') id: string, @Body() updatePermissionDto: UpdatePermissionDto) {
    return this.permissionsService.update(+id, updatePermissionDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Deletar permissão' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Permissão deletada com sucesso' })
  remove(@Param('id') id: string) {
    return this.permissionsService.remove(+id);
  }

  // Endpoints para gerenciar associações role-permission
  @Post('assign-role')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atribuir permission a um role' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Permission atribuída com sucesso' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Role já possui esta permission' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Role ou permission não encontrado' })
  assignPermissionToRole(@Body() assignPermissionDto: AssignPermissionToRoleDto, @GetUser() user: User) {
    return this.permissionsService.assignPermissionToRole(assignPermissionDto, user);
  }

  @Delete('remove-role')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Remover permission de um role' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Permission removida com sucesso' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Associação role-permission não encontrada' })
  removePermissionFromRole(@Body() removePermissionDto: RemovePermissionFromRoleDto) {
    return this.permissionsService.removePermissionFromRole(removePermissionDto);
  }

  @Get('role/:roleId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar permissions de um role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de permissions do role' })
  getRolePermissions(@Param('roleId') roleId: string) {
    return this.permissionsService.getRolePermissions(+roleId);
  }

  @Get(':id/roles')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar roles que possuem uma permission específica' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de roles com a permission' })
  getPermissionRoles(@Param('id') id: string) {
    return this.permissionsService.getPermissionRoles(+id);
  }
}
