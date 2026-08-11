import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query, UseGuards, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserAdminDto } from './dto/create-user-admin.dto';
import { UpdateProviderUserDto } from './dto/update-provider-user.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserSelectionFilterDto } from './dto/user-selection.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User, UserType } from '../../entities/user.entity';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { CreateUserReviewDto } from './dto/create-review.dto';
import { UpdateUserReviewDto } from './dto/update-review.dto';
import { ParseIntPipe } from '@nestjs/common';
import { ActivityActionType } from '../../entities/activity-log.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Criar um novo usuário' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Usuário criado com sucesso' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Post('provider')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  createByProvider(
    @Body() createUserProviderDto: CreateUserAdminDto,
    @GetUser() user: User,
  ) {
    return this.usersService.createByProvider(createUserProviderDto, user);
  }

  @Put('provider/edit/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Editar usuário provider' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usuário provider editado com sucesso' })
  updateProviderUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProviderUserDto: UpdateProviderUserDto,
    @GetUser() user: User,
  ) {
    return this.usersService.updateProviderUser(id, updateProviderUserDto, user);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN, UserType.PROVIDER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar todos os usuários' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de usuários' })
  @ApiQuery({ name: 'user_type', required: false, enum: UserType, description: 'Filtrar por tipo de usuário' })
  findAll(@Query('user_type') userType?: UserType) {
    return this.usersService.findAll(userType);
  }

  @Get('selection')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN, UserType.PROVIDER)
  @ApiBearerAuth('JWT-auth')
  findForProviderSelection(@Query() filterDto: UserSelectionFilterDto) {
    return this.usersService.findForProviderSelection(filterDto);
  }




  @Get('me/favorites')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Listar favoritos do usuário logado',
    description: 'Retorna todos os produtos favoritados pelo usuário autenticado'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de produtos favoritados'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  async getMyFavorites(@GetUser() user: User) {
    return await this.usersService.getUserFavorites(user.id);
  }

  @Get('me/favorites/:produtoId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Verificar se um produto é favorito',
    description: 'Retorna um objeto indicando se o produto está nos favoritos do usuário (isFavorite: boolean)'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Status do favorito retornado com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  async getFavoriteDetails(
    @GetUser() user: User,
    @Param('produtoId') produtoId: string
  ) {
    return await this.usersService.getFavoriteDetails(user.id, +produtoId);
  }

  @Post('me/favorites/:produtoId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  async addToFavorites(
    @GetUser() user: User,
    @Param('produtoId') produtoId: string
  ) {
    return await this.usersService.addToFavorites(user.id, +produtoId);
  }

  @Delete('me/favorites/:produtoId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async removeFavorite(
    @GetUser() user: User,
    @Param('produtoId') produtoId: string
  ) {
    return await this.usersService.removeFromFavorites(user.id, +produtoId);
  }

  @Post('me/favorites/:produtoId/toggle')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async toggleFavorite(
    @GetUser() user: User,
    @Param('produtoId') produtoId: string
  ) {
    return await this.usersService.toggleFavorite(user.id, +produtoId);
  }

  @Get('me/favorites/check/:produtoId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async checkFavorite(
    @GetUser() user: User,
    @Param('produtoId') produtoId: string
  ) {
    return await this.usersService.checkFavorite(user.id, +produtoId);
  }

  @Get('me/statistics')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async getMyStatistics(@GetUser() user: User) {
    return await this.usersService.getUserStatistics(user.id);
  }

  @Get('me/activity')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async getMyActivity(@GetUser() user: User) {
    return await this.usersService.getUserActivity(user.id);
  }

  @Get('me/notifications')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async getMyNotifications(@GetUser() user: User) {
    return await this.usersService.getUserNotifications(user.id);
  }

  @Patch('me/notifications/:id/read')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async markNotificationAsRead(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) notificationId: number,
  ) {
    return await this.usersService.markNotificationAsRead(user.id, notificationId);
  }

  @Delete('me/notifications/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async deleteMyNotification(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) notificationId: number,
  ) {
    return await this.usersService.deleteNotification(user.id, notificationId);
  }

  @Get('me/reviews')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async getMyReviews(@GetUser() user: User) {
    return await this.usersService.getUserReviews(user.id);
  }

  @Post('me/reviews')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  async createMyReview(
    @GetUser() user: User,
    @Body() createReviewDto: CreateUserReviewDto
  ) {
    return await this.usersService.createUserReview(user.id, createReviewDto);
  }

  @Patch('me/reviews/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async updateMyReview(
    @GetUser() user: User,
    @Param('id') reviewId: string,
    @Body() updateReviewDto: UpdateUserReviewDto
  ) {
    return await this.usersService.updateUserReview(user.id, +reviewId, updateReviewDto);
  }

  @Delete('me/reviews/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMyReview(
    @GetUser() user: User,
    @Param('id') reviewId: string
  ) {
    return await this.usersService.deleteUserReview(user.id, +reviewId);
  }

  @Patch('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atualizar perfil do usuário logado',
    description: 'Permite atualizar dados pessoais como nome, email, telefone, avatar e idioma'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Perfil atualizado com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Email já está sendo usado por outro usuário',
  })
  async updateMyProfile(
    @GetUser() user: User,
    @Body() updateProfileDto: UpdateUserProfileDto
  ) {
    return await this.usersService.updateMyProfile(user.id, updateProfileDto);
  }

  @Put('me/avatar')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  async updateMyAvatar(
    @GetUser() user: User,
    @Body() updateAvatarDto: UpdateAvatarDto
  ) {
    return await this.usersService.updateMyAvatar(user.id, updateAvatarDto);
  }

  @Get(':id/login-history')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar histórico de logins de um usuário',
    description: 'Retorna os eventos de login/logout registrados para o usuário informado',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getUserLoginHistory(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() requester: User,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    return this.usersService.getUserLoginHistory(
      id,
      {
        page: Number.isFinite(parsedPage) ? parsedPage : 1,
        limit: Number.isFinite(parsedLimit) ? parsedLimit : 20,
      },
      requester,
    );
  }

  @Get(':id/activity')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar atividades registradas de um usuário',
    description: 'Retorna os eventos registrados no sistema relacionados ao usuário informado',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({
    name: 'action_type',
    required: false,
    enum: ActivityActionType,
    description: 'Filtrar por tipo de atividade registrada',
  })
  async getUserActivityHistory(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() requester: User,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('action_type') actionType?: ActivityActionType,
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const normalizedActionType =
      actionType && Object.values(ActivityActionType).includes(actionType)
        ? actionType
        : undefined;

    return this.usersService.getUserActivityHistory(
      id,
      {
        page: Number.isFinite(parsedPage) ? parsedPage : 1,
        limit: Number.isFinite(parsedLimit) ? parsedLimit : 20,
        actionType: normalizedActionType,
      },
      requester,
    );
  }


  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN, UserType.PROVIDER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Buscar usuário por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usuário encontrado' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar usuário' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usuário atualizado com sucesso' })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - Apenas administradores podem modificar user',
  })
  update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @GetUser() currentUser: User
  ) {
    return this.usersService.update(+id, updateUserDto, currentUser);
  }

  @Put(':id/status')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Alterar status do usuário',
    description: 'Ativa ou desativa um usuário. Apenas administradores podem usar esta rota.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Status do usuário alterado com sucesso' 
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticação inválido',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado - apenas administradores podem alterar status de usuários',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Usuário não encontrado',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Status inválido ou usuário já possui o status informado',
  })
  updateUserStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStatusDto: UpdateUserStatusDto,
    @GetUser() currentUser: User
  ) {
    return this.usersService.updateUserStatus(id, updateStatusDto.is_active, currentUser);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar usuário' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Usuário deletado com sucesso' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(+id);
  }
}
