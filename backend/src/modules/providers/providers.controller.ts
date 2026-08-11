import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  Query,
  UseGuards,
  UseInterceptors,
  Put,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ProviderFilterDto } from './dto/provider-filter.dto';
import { ProviderStatusResponseDto } from './dto/provider-status-response.dto';
import { ProviderDetailedInfoDto } from './dto/provider-detailed-info.dto';
import { ProviderPublicInfoDto } from './dto/provider-public-info.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { Provider } from '../../entities/provider.entity';
import { CreateProviderFromRequestDto } from './dto/create-provider-from-request.dto';
import { AssignUsersToProviderDto } from './dto/assign-users-to-provider.dto';
import { InviteUserDto } from './dto/invite-user.dto';
import { ApproveProviderDto } from './dto/approve-provider.dto';
import { UpdateProviderStatusDto } from './dto/update-provider-status.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User, UserType } from '../../entities/user.entity';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProviderRolesGuard } from '../auth/guards/provider-roles.guard';
import { ProviderRoles } from '../auth/decorators/provider-roles.decorator';
import { ProviderUserRole } from '../../entities/provider-user.entity';
import { CleanProviderDataInterceptor } from './interceptors/clean-provider-data.interceptor';
import { AssociateUserToProviderDto } from './dto/associate-user-to-provider.dto';

@ApiTags('Providers')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(CleanProviderDataInterceptor)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Criar um novo provider' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Provider criado com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas usuários autenticados podem criar providers',
  })
  create(@Body() createProviderDto: CreateProviderDto, @GetUser() user: User) {
    return this.providersService.create(createProviderDto, user);
  }

  @Get('my-status')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Verificar status do usuário atual e provider associado',
    description: 'Retorna informações sobre o usuário atual e se tem provider associado'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Status do usuário e provider'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  async getMyStatus(@GetUser() user: User) {
    return this.providersService.getUserProviderStatus(user);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Listar providers com paginação e filtros',
    description: 'Retorna uma lista paginada de providers com opções de filtro e ordenação'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista paginada de providers',
    type: PaginatedResponseDto<Provider>
  })
  @ApiQuery({ name: 'page', required: false, description: 'Número da página (padrão: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Resultados por página (padrão: 10, máximo: 100)' })
  @ApiQuery({ name: 'company_name', required: false, description: 'Filtrar por nome da empresa' })
  @ApiQuery({ name: 'is_verified', required: false, description: 'Filtrar por status de verificação' })
  @ApiQuery({ name: 'address', required: false, description: 'Filtrar por endereço' })
  @ApiQuery({ name: 'latitude', required: false, description: 'Filtrar por latitude (busca aproximada)' })
  @ApiQuery({ name: 'longitude', required: false, description: 'Filtrar por longitude (busca aproximada)' })
  @ApiQuery({ name: 'sort_by', required: false, description: 'Campo para ordenação (company_name, created_at, is_verified, latitude, longitude)' })
  @ApiQuery({ name: 'sort_order', required: false, description: 'Direção da ordenação (ASC, DESC)' })
  findAll(@Query() filterDto: ProviderFilterDto) {
    return this.providersService.findAll(filterDto);
  }

  @Get('user/:userId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Buscar provider por ID do usuário proprietário',
    description: 'Retorna o provider associado ao usuário especificado, incluindo seu estado de aprovação (is_verified)'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Provider encontrado com estado de aprovação ou null se não existir',
    type: ProviderStatusResponseDto
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Provider não encontrado para este usuário' 
  })
  findByUserId(@Param('userId') userId: string) {
    return this.providersService.findByUserIdWithStatus(+userId);
  }

  @Get('pending-approval')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Listar providers pendentes de aprovação',
    description: 'Retorna uma lista de providers que ainda não foram verificados (is_verified = false)'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de providers pendentes de aprovação',
    type: [ProviderStatusResponseDto]
  })
  findPendingApproval() {
    return this.providersService.findPendingApprovalWithStatus();
  }

  @Get(':id/stats')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER, ProviderUserRole.STAFF)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Obter estatísticas gerais do provedor (Dashboard)',
    description: 'Retorna KPIs como total de reservas, visualizações, favoritos, reviews, rating médio e receita total',
  })
  @ApiParam({ name: 'id', description: 'ID do provedor', example: 1 })
  @ApiResponse({ status: HttpStatus.OK, description: 'Estatísticas do provedor' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Token inválido' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Sem permissão' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Provider não encontrado' })
  async getProviderStats(@Param('id') id: string) {
    return this.providersService.getProviderStats(+id);
  }

  @Get(':id/detailed')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER, ProviderUserRole.STAFF)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obter informações detalhadas do provider',
    description: 'Retorna informações completas do provider incluindo estatísticas, produtos recentes e reviews'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Informações detalhadas do provider',
    type: ProviderDetailedInfoDto
  })
  @ApiResponse({ 
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token inválido'
  })
  @ApiResponse({ 
    status: HttpStatus.FORBIDDEN,
    description: 'Sem permissão'
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Provider não encontrado' 
  })
  getDetailedInfo(@Param('id') id: string) {
    return this.providersService.getDetailedInfo(+id);
  }

  @Get(':id/public')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter informações públicas do provider',
    description: 'Retorna informações públicas do provider para clientes, incluindo produtos em destaque'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Informações públicas do provider',
    type: ProviderPublicInfoDto
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provider não encontrado'
  })
  getPublicInfo(@Param('id') id: string) {
    return this.providersService.getProviderPublicInfo(+id);
  }

  @Get(':id/public/products')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar produtos públicos do provider',
    description: 'Lista todos os produtos aprovados e disponíveis de um provider para clientes'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provider',
    example: 1
  })
  @ApiQuery({
    name: 'page',
    description: 'Número da página',
    example: 1,
    required: false
  })
  @ApiQuery({
    name: 'limit',
    description: 'Itens por página',
    example: 10,
    required: false
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de produtos públicos do provider'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provider não encontrado'
  })
  getPublicProducts(
    @Param('id') id: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    return this.providersService.getProviderPublicProducts(+id, +page, +limit);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar provider por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Provider encontrado' })
  findOne(@Param('id') id: string) {
    return this.providersService.findOne(+id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(CleanProviderDataInterceptor)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Atualizar provider',
    description: 'Atualiza os dados de um provider. Aceita documentos e imagens em base64 que serão salvos como arquivos físicos.'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Provider atualizado com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Dados inválidos ou erro ao processar documentos/imagens',
  })
  update(
    @Param('id') id: string,
    @Body() updateProviderDto: UpdateProviderDto,
    @GetUser() user: User,
  ) {
    return this.providersService.update(+id, updateProviderDto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Deletar provider' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Provider deletado com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Apenas administradores podem deletar providers',
  })
  remove(@Param('id') id: string) {
    return this.providersService.remove(+id);
  }

  @Put(':id/status')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Ativar/Desativar provider',
    description: 'Permite que apenas administradores ativem ou desativem providers'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Status do provider atualizado com sucesso',
    type: Provider
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Apenas administradores podem alterar o status de providers'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provider não encontrado'
  })
  updateStatus(
    @Param('id') id: string,
    @Body() updateProviderStatusDto: UpdateProviderStatusDto,
    @GetUser() user: User,
  ) {
    return this.providersService.updateStatus(+id, updateProviderStatusDto, user);
  }

  // Endpoints administrativos para o novo fluxo de provedores

  @Post('admin/create-from-request')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Criar provedor a partir de solicitação (Admin)',
    description: 'Permite que administradores criem provedores baseados em solicitações pendentes e associem usuários'
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Provedor criado com sucesso a partir da solicitação',
    type: Provider
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Solicitação não encontrada ou usuários não encontrados'
  })
  async createFromRequest(
    @Body() createProviderFromRequestDto: CreateProviderFromRequestDto,
    @GetUser() adminUser: User,
  ) {
    return this.providersService.createFromRequest(createProviderFromRequestDto, adminUser);
  }

  @Post(':id/admin/assign-users')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Associar usuários a provedor (Admin)',
    description: 'Permite que administradores associem múltiplos usuários a um provedor existente. A role do usuário no provedor é sempre "staff" por padrão e não deve ser enviada no body.'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuários associados com sucesso ao provedor'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores ou usuários já associados'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provedor ou usuários não encontrados'
  })
  async assignUsersToProvider(
    @Param('id') id: string,
    @Body() assignUsersDto: AssignUsersToProviderDto,
    @GetUser() adminUser: User,
  ) {
    return this.providersService.assignUsersToProvider(+id, assignUsersDto, adminUser);
  }

  @Post(':id/admin/associate-user')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Associar um usuário (tipo provider) a um provedor (Admin)',
    description: 'Associa um usuário do tipo PROVIDER ao provedor como staff (padrão). Não enviar providerRole no body.'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuário associado com sucesso ao provedor'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provedor ou usuário não encontrado'
  })
  async associateUserToProvider(
    @Param('id') id: string,
    @Body() dto: AssociateUserToProviderDto,
    @GetUser() adminUser: User,
  ) {
    return this.providersService.associateUserToProvider(+id, dto, adminUser);
  }

  @Delete(':providerId/admin/users/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Remover usuário de provedor (Admin)',
    description: 'Permite que administradores removam a associação de um usuário com um provedor'
  })
  @ApiParam({
    name: 'providerId',
    description: 'ID do provedor',
    example: 1
  })
  @ApiParam({
    name: 'userId',
    description: 'ID do usuário',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Usuário removido do provedor com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Associação usuário-provedor não encontrada'
  })
  async removeUserFromProvider(
    @Param('providerId') providerId: string,
    @Param('userId') userId: string,
    @GetUser() adminUser: User,
  ) {
    return this.providersService.removeUserFromProvider(+providerId, +userId, adminUser);
  }

  @Patch(':providerId/admin/users/:userId/role')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Atualizar role de usuário em provedor (Admin)',
    description: 'Permite que administradores alterem o role de um usuário em um provedor'
  })
  @ApiParam({
    name: 'providerId',
    description: 'ID do provedor',
    example: 1
  })
  @ApiParam({
    name: 'userId',
    description: 'ID do usuário',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Role do usuário atualizado com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Associação usuário-provedor não encontrada'
  })
  async updateUserRole(
    @Param('providerId') providerId: string,
    @Param('userId') userId: string,
    @Body('role') newRole: string,
    @GetUser() adminUser: User,
  ) {
    return this.providersService.updateUserRole(+providerId, +userId, newRole, adminUser);
  }

  // Endpoints com permissões específicas de provedores

  @Patch(':id/settings')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Atualizar configurações do provedor',
    description: 'Permite que owners e managers atualizem as configurações do provedor'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configurações atualizadas com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas owners e managers'
  })
  async updateProviderSettings(
    @Param('id') id: string,
    @Body() updateDto: UpdateProviderDto,
    @GetUser() user: User,
  ) {
    return await this.providersService.updateProviderSettings(+id, updateDto, user);
  }

  @Get(':id/staff')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER, ProviderUserRole.STAFF)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Listar equipe do provedor',
    description: 'Permite que membros da equipe vejam todos os usuários associados ao provedor'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de membros da equipe'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - usuário não está associado ao provedor'
  })
  async getProviderStaff(
    @Param('id') id: string,
    @GetUser() user: User,
  ) {
    return await this.providersService.getProviderStaff(+id);
  }

  @Post(':id/invite-user')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Convidar usuário para o provedor',
    description: 'Permite que owners e managers convidem novos usuários para a equipe'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Convite enviado com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas owners e managers podem convidar'
  })
  async inviteUserToProvider(
    @Param('id') id: string,
    @Body() inviteDto: InviteUserDto,
    @GetUser() user: User,
  ) {
    await this.providersService.inviteUserToProvider(+id, inviteDto, user);
    return { message: 'Usuário convidado com sucesso' };
  }

  @Delete(':id/staff/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Remover membro da equipe',
    description: 'Permite que apenas owners removam membros da equipe do provedor'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do provedor',
    example: 1
  })
  @ApiParam({
    name: 'userId',
    description: 'ID do usuário a ser removido',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Membro removido com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido'
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas owners podem remover membros'
  })
  async removeStaffMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @GetUser() user: User,
  ) {
    await this.providersService.removeStaffMember(+id, +userId, user);
    return { message: 'Membro removido com sucesso' };
  }

  // Endpoints para gerenciar convites de usuários
  @Get('invitations/pending')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar convites pendentes do usuário' })
  @ApiResponse({ status: 200, description: 'Lista de convites pendentes' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async getPendingInvitations(@GetUser() user: User) {
    return await this.providersService.getUserPendingInvitations(user.id);
  }

  @Post('invitations/:invitationId/accept')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Aceitar convite para provedor' })
  @ApiParam({ name: 'invitationId', description: 'ID do convite' })
  @ApiResponse({ status: 200, description: 'Convite aceito com sucesso' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Convite não encontrado' })
  async acceptInvitation(
    @Param('invitationId') invitationId: string,
    @GetUser() user: User,
  ) {
    await this.providersService.acceptProviderInvitation(+invitationId, user);
    return { message: 'Convite aceito com sucesso' };
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Aprovar/Rejeitar provedor',
    description: 'Permite que administradores aprovem ou rejeitem um provedor'
  })
  @ApiParam({ name: 'id', description: 'ID do provedor' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Provedor atualizado com sucesso' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Token inválido' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Sem permissão' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Provedor não encontrado' })
  async approveProvider(
    @Param('id') id: string,
    @Body() approveDto: ApproveProviderDto,
    @GetUser() adminUser: User,
  ) {
    return await this.providersService.approveProvider(+id, approveDto, adminUser);
  }

  @Get(':id/invitations')
  @UseGuards(AuthGuard('jwt'), ProviderRolesGuard)
  @ProviderRoles(ProviderUserRole.OWNER, ProviderUserRole.MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar convites enviados pelo provedor' })
  @ApiParam({ name: 'id', description: 'ID do provedor' })
  @ApiResponse({ status: 200, description: 'Lista de convites enviados' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Sem permissão para esta operação' })
  async getProviderInvitations(
    @Param('id') id: string,
    @GetUser() user: User,
  ) {
    return await this.providersService.getProviderInvitations(+id);
  }
}

// Remover bloco duplicado fora da classe
