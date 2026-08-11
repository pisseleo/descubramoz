import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

import { AccessRequestsService } from './access-requests.service';
import { GetUser } from './decorators/get-user.decorator';
import { Roles } from './decorators/roles.decorator';
import { RolesGuard } from './guards/roles.guard';
import { User, UserType } from '../../entities/user.entity';
import { AccountAccessRequest } from '../../entities/account-access-request.entity';

import { RequestAdminAccessDto } from './dto/request-admin-access.dto';
import { ReviewAccessRequestDto } from './dto/review-access-request.dto';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import { AccessRequestsFilterDto } from './dto/access-requests-filter.dto';
import { AccessRequestsStatsDto } from './dto/access-requests-stats.dto';
import { CreateProviderInviteDto, AcceptProviderInviteDto } from './dto/provider-invite.dto';

@ApiTags('Access Requests')
@Controller('access-requests')
@ApiBearerAuth('JWT-auth')
export class AccessRequestsController {
  constructor(private accessRequestsService: AccessRequestsService) {}

  @Post('request')
  @UseGuards(ThrottlerGuard, AuthGuard('jwt'))
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Solicitar acesso administrativo' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Solicitação de acesso criada com sucesso',
    type: AccountAccessRequest,
  })
  async requestAdminAccess(
    @GetUser() user: User,
    @Body() requestDto: RequestAdminAccessDto,
  ): Promise<AccountAccessRequest> {
    return this.accessRequestsService.requestAdminAccess(user.id, requestDto);
  }

  @Get('my-requests')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Listar minhas solicitações de acesso' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de solicitações do usuário',
    type: [AccountAccessRequest],
  })
  async getMyRequests(@GetUser() user: User): Promise<AccountAccessRequest[]> {
    return this.accessRequestsService.getMyRequests(user.id);
  }

  @Get('all')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER)
  @ApiOperation({ summary: 'Listar todas as solicitações de acesso (Admin/Content Manager)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de todas as solicitações',
    type: [AccountAccessRequest],
  })
  async getAllRequests(@GetUser() user: User): Promise<AccountAccessRequest[]> {
    return this.accessRequestsService.getAllRequests(user);
  }

  @Get('filtered')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER)
  @ApiOperation({ summary: 'Listar solicitações de acesso com filtros (Admin/Content Manager)' })
  @ApiQuery({ name: 'request_type', required: false, enum: ['admin_access', 'super_admin_access', 'provider_access', 'content_manager_access'] })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'approved', 'rejected', 'cancelled'] })
  @ApiQuery({ name: 'requested_by_id', required: false, type: Number })
  @ApiQuery({ name: 'provider_id', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, description: 'Buscar por nome ou email do solicitante' })
  @ApiQuery({ name: 'page', required: false, type: Number, default: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, default: 10 })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de solicitações com filtros',
  })
  async getFilteredRequests(
    @GetUser() user: User,
    @Query() filterDto: AccessRequestsFilterDto,
  ) {
    return this.accessRequestsService.getFilteredRequests(user, filterDto);
  }

  @Get('stats')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER)
  @ApiOperation({ summary: 'Estatísticas de solicitações de acesso (Admin/Content Manager)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Contadores agregados de solicitações',
    type: AccessRequestsStatsDto,
  })
  async getRequestsStats(
    @GetUser() user: User,
  ): Promise<AccessRequestsStatsDto> {
    return this.accessRequestsService.getRequestsStats(user);
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Obter detalhes de uma solicitação específica' })
  @ApiParam({ name: 'id', description: 'ID da solicitação' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Detalhes da solicitação',
    type: AccountAccessRequest,
  })
  async getRequestById(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: User,
  ): Promise<AccountAccessRequest> {
    return this.accessRequestsService.getRequestById(id, user);
  }

  @Put(':id/review')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER)
  @ApiOperation({ summary: 'Revisar uma solicitação de acesso (Admin/Content Manager)' })
  @ApiParam({ name: 'id', description: 'ID da solicitação' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Solicitação revisada com sucesso',
    type: AccountAccessRequest,
  })
  async reviewRequest(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: User,
    @Body() reviewDto: ReviewAccessRequestDto,
  ): Promise<AccountAccessRequest> {
    return this.accessRequestsService.reviewRequest(id, user, reviewDto);
  }

  @Delete(':id/cancel')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancelar uma solicitação de acesso' })
  @ApiParam({ name: 'id', description: 'ID da solicitação' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Solicitação cancelada com sucesso',
  })
  async cancelRequest(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: User,
  ): Promise<void> {
    return this.accessRequestsService.cancelRequest(id, user.id);
  }

  // ===== ROTAS PARA GERENCIAR CONVITES DE PROVIDER =====

  @Post('provider-invite')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Convidar usuário para um provider' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Convite criado com sucesso',
  })
  async createProviderInvite(
    @GetUser() user: User,
    @Body() inviteDto: CreateProviderInviteDto,
  ) {
    return this.accessRequestsService.createProviderInvite(user, inviteDto);
  }

  @Get('provider-invites')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Listar convites de provider' })
  @ApiQuery({ name: 'provider_id', required: false, type: Number, description: 'ID do provider para filtrar' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de convites de provider',
  })
  async getProviderInvites(
    @GetUser() user: User,
    @Query('provider_id') providerId?: number,
  ) {
    return this.accessRequestsService.getProviderInvites(user, providerId);
  }

  @Post('provider-invite/accept')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Aceitar convite de provider' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Convite aceito com sucesso',
  })
  async acceptProviderInvite(
    @Body() acceptDto: AcceptProviderInviteDto,
  ) {
    return this.accessRequestsService.acceptProviderInvite(acceptDto);
  }

  @Delete('provider-invite/:id')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancelar convite de provider' })
  @ApiParam({ name: 'id', description: 'ID do convite' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Convite cancelado com sucesso',
  })
  async cancelProviderInvite(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: User,
  ): Promise<void> {
    return this.accessRequestsService.cancelProviderInvite(id, user);
  }
}
