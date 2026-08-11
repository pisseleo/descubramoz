import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { GetUser } from './decorators/get-user.decorator';
import { User, UserType } from '../../entities/user.entity';
import { AccessRequestsService } from './access-requests.service';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';

@ApiTags('Admin Management')
@Controller('admin')
@UseGuards(ThrottlerGuard, AuthGuard('jwt'), RolesGuard)
@ApiBearerAuth('JWT-auth')
export class AdminManagementController {
  constructor(private accessRequestsService: AccessRequestsService) {}

  @Post('create')
  @Roles(UserType.ADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar conta administrativa (Super Admin apenas)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Conta administrativa criada com sucesso',
    type: User,
  })
  async createAdminUser(
    @GetUser() adminUser: User,
    @Body() createAdminDto: CreateAdminUserDto,
  ): Promise<Partial<User>> {
    return this.accessRequestsService.createAdminUser(adminUser, createAdminDto);
  }

  @Get('admins')
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar usuários administrativos com roles e permissions' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de usuários administrativos com roles e permissions',
  })
  async getAdminUsers(
    @GetUser() adminUser: User,
  ): Promise<any[]> {
    return this.accessRequestsService.getAdminUsers(adminUser);
  }

  @Put('edit/:id')
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Editar usuário administrativo (Super Admin apenas)' })
  @ApiParam({ name: 'id', description: 'ID do usuário administrativo' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuário administrativo editado com sucesso',
    type: User,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Usuário não encontrado',
  })
  async updateAdminUser(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() adminUser: User,
    @Body() updateAdminDto: UpdateAdminUserDto,
  ): Promise<Partial<User>> {
    return this.accessRequestsService.updateAdminUser(id, adminUser, updateAdminDto);
  }
}