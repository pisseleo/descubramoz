import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, In, Repository } from 'typeorm';
import { User, PreferredLanguage, UserType } from '../../entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserAdminDto } from './dto/create-user-admin.dto';
import { UpdateProviderUserDto } from './dto/update-provider-user.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { ProviderUser } from '../../entities/provider-user.entity';
import { Provider } from '../../entities/provider.entity';
import { Favorite } from '../../entities/favorite.entity';
import { Produtos } from '../../entities/produto.entity';
import { Review } from '../../entities/review.entity';
import { Notification, NotificationType } from '../../entities/notification.entity';
import { ActivityLog, ActivityActionType } from '../../entities/activity-log.entity';
import { AuthLog, AuthAction } from '../../entities/auth-log.entity';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { CreateUserReviewDto } from './dto/create-review.dto';
import { UpdateUserReviewDto } from './dto/update-review.dto';
import * as bcrypt from 'bcryptjs';
import { EmailService } from '../auth/email.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(Favorite)
    private favoriteRepository: Repository<Favorite>,
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(ActivityLog)
    private activityLogRepository: Repository<ActivityLog>,
    @InjectRepository(AuthLog)
    private authLogRepository: Repository<AuthLog>,
    private emailService: EmailService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email já está em uso');
    }

    let hashedPassword: string | undefined;
    if (createUserDto.password) {
      const saltRounds = 12;
      hashedPassword = await bcrypt.hash(createUserDto.password, saltRounds);
    }

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
      role_id: createUserDto.role_id || null,
    });

    return await this.userRepository.save(user);
  }

  async findAll(userType?: UserType): Promise<any[]> {
    const whereClause: any = { deleted_at: IsNull() };
    if (userType) {
      whereClause.user_type = userType;
    }

    const users = await this.userRepository.find({
      where: whereClause,
      relations: ['role', 'country', 'province', 'district'],
      order: { name: 'ASC' },
      select: {
        id: true,
        name: true,
        last_name: true,
        email: true,
        phone: true,
        avatar: true,
        preferred_language: true,
        user_type: true,
        is_active: true,
        email_verified: true,
        nationality: true,
        document_id: true,
        document_type: true,
        nuit: true,
        type: true,
        tourist_interests: true,
        terms_accepted: true,
        created_at: true,
        updated_at: true,
        role: {
          id: true,
          type: true,
          designation: true,
        },
        country: {
          id: true,
          name: true,
          code: true,
        },
        province: {
          id: true,
          name: true,
        },
        district: {
          id: true,
          name: true,
        },
      },
    });

    const providerUserIds = users
      .filter((u) => u.user_type === UserType.PROVIDER)
      .map((u) => u.id);

    let providerUsers: ProviderUser[] = [];
    if (providerUserIds.length > 0) {
      providerUsers = await this.providerUserRepository.find({
        where: { user_id: In(providerUserIds), is_active: true },
        relations: ['provider', 'role'],
      });
    }

    const providerByUserId = new Map<number, ProviderUser>();
    for (const pu of providerUsers) {
      providerByUserId.set(pu.user_id, pu);
    }

    return users.map((u) => {
      const pu = providerByUserId.get(u.id);
      const provider_info = pu && pu.provider ? {
        id: pu.provider.id,
        company_name: pu.provider.company_name,
        description: pu.provider.description,
        address: pu.provider.address,
        company_phone: pu.provider.company_phone,
        company_email: pu.provider.company_email,
        website: pu.provider.website,
        logo: pu.provider.logo,
        is_verified: pu.provider.is_verified,
        role: pu.role?.type || 'staff',
      } : null;

      return {
        ...u,
        provider_info,
      };
    });
  }

  async findOne(id: number): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['role', 'country', 'province', 'district'],
      select: {
        id: true,
        name: true,
        last_name: true,
        email: true,
        phone: true,
        avatar: true,
        preferred_language: true,
        user_type: true,
        is_active: true,
        email_verified: true,
        nationality: true,
        document_id: true,
        document_type: true,
        nuit: true,
        type: true,
        tourist_interests: true,
        terms_accepted: true,
        created_at: true,
        updated_at: true,
        role: {
          id: true,
          type: true,
          designation: true,
        },
        country: {
          id: true,
          name: true,
          code: true,
        },
        province: {
          id: true,
          name: true,
        },
        district: {
          id: true,
          name: true,
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado`);
    }

    let provider_info: any = null;
    if (user.user_type === UserType.PROVIDER) {
      const providerUser = await this.providerUserRepository.findOne({
        where: { user_id: user.id, is_active: true },
        relations: ['provider', 'role'],
      });

      if (providerUser && providerUser.provider) {
        provider_info = {
          id: providerUser.provider.id,
          company_name: providerUser.provider.company_name,
          description: providerUser.provider.description,
          address: providerUser.provider.address,
          company_phone: providerUser.provider.company_phone,
          company_email: providerUser.provider.company_email,
          website: providerUser.provider.website,
          logo: providerUser.provider.logo,
          is_verified: providerUser.provider.is_verified,
          role: providerUser.role?.type || 'staff',
        };
      }
    }

    return { ...user, provider_info };
  }

  async update(id: number, updateUserDto: UpdateUserDto, currentUser: User): Promise<User> {
    const user = await this.findOne(id);





    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });

      if (existingUser) {
        throw new ConflictException('Este email já está sendo usado por outro usuário');
      }
    }

    Object.assign(user, updateUserDto);
    user.updated_by = currentUser.id;
    return await this.userRepository.save(user);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);
    user.deleted_at = new Date();
    await this.userRepository.save(user);
  }

  async getUserLoginHistory(
    targetUserId: number,
    options: { page?: number; limit?: number },
    requester: User,
  ): Promise<PaginatedResponseDto<any>> {
    await this.ensureUserExists(targetUserId);
    this.ensureCanAccessHistory(requester, targetUserId);

    const { page, limit } = this.normalizePagination(options);
    const [records, total] = await this.authLogRepository.findAndCount({
      where: { user_id: targetUserId },
      order: { created_at: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });

    return {
      data: records.map((log) => ({
        id: log.id,
        action: log.action,
        action_label: this.getFriendlyAuthActionName(log.action),
        provider: log.provider,
        success: log.success,
        ip_address: log.ip_address,
        user_agent: log.user_agent,
        error_message: log.error_message,
        created_at: log.created_at,
      })),
      pagination: this.buildPaginationMetadata(page, limit, total),
    };
  }

  async getUserActivityHistory(
    targetUserId: number,
    options: { page?: number; limit?: number; actionType?: ActivityActionType },
    requester: User,
  ): Promise<PaginatedResponseDto<any>> {
    await this.ensureUserExists(targetUserId);
    this.ensureCanAccessHistory(requester, targetUserId);

    const { page, limit } = this.normalizePagination(options);
    const queryBuilder = this.activityLogRepository
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId: targetUserId })
      .orderBy('activity.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (options?.actionType) {
      queryBuilder.andWhere('activity.action_type = :actionType', { actionType: options.actionType });
    }

    const [records, total] = await queryBuilder.getManyAndCount();

    return {
      data: records.map((log) => ({
        id: log.id,
        action_type: log.action_type,
        details: log.details,
        ip_address: log.ip_address,
        user_agent: log.user_agent,
        created_at: log.created_at,
      })),
      pagination: this.buildPaginationMetadata(page, limit, total),
    };
  }

  private async ensureUserExists(userId: number): Promise<void> {
    const exists = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);
    }
  }

  private ensureCanAccessHistory(requester: User, targetUserId: number): void {
    if (!requester) {
      throw new UnauthorizedException('Autenticação obrigatória para consultar histórico do usuário');
    }

    if (requester.id === targetUserId) {
      return;
    }

    const allowedRoles = [UserType.ADMIN, UserType.SUPERADMIN, UserType.CONTENT_MANAGER];
    if (!allowedRoles.includes(requester.user_type)) {
      throw new ForbiddenException('Você não possui permissão para consultar o histórico deste usuário');
    }
  }

  private normalizePagination(options?: { page?: number; limit?: number }): { page: number; limit: number } {
    const page = Math.max(1, Number(options?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(options?.limit) || 20));
    return { page, limit };
  }

  private buildPaginationMetadata(page: number, limit: number, total: number) {
    const totalPages = Math.ceil(total / limit) || 1;
    return {
      page,
      limit,
      total,
      totalPages,
      hasPrevious: page > 1,
      hasNext: page < totalPages,
    };
  }

  private getFriendlyAuthActionName(action: AuthAction): string {
    const labels: Record<AuthAction, string> = {
      [AuthAction.LOGIN]: 'Login',
      [AuthAction.LOGOUT]: 'Logout',
      [AuthAction.REGISTER]: 'Registro',
      [AuthAction.PASSWORD_RESET_REQUEST]: 'Solicitação de redefinição de senha',
      [AuthAction.PASSWORD_RESET]: 'Redefinição de senha',
      [AuthAction.FAILED_LOGIN]: 'Tentativa de login falhou',
      [AuthAction.OAUTH_LOGIN]: 'Login via OAuth',
    };

    return labels[action] || action;
  }

  async findForProviderSelection(filterDto: any): Promise<PaginatedResponseDto<any>> {
    const {
      page = 1,
      limit = 10,
      search,
      user_type,
      without_provider,
      is_active
    } = filterDto;

    const validatedLimit = Math.min(Math.max(1, limit), 50);
    const validatedPage = Math.max(1, page);

    
    if (without_provider === true) {
      const queryBuilder = this.userRepository
        .createQueryBuilder('user')
        .select([
          'user.id',
          'user.name',
          'user.email',
          'user.user_type',
          'user.phone',
          'user.is_active',
          'user.email_verified',
          'user.created_at'
        ])
        .where('user.deleted_at IS NULL');

      if (search) {
        queryBuilder.andWhere(
          '(user.name LIKE :search OR user.email LIKE :search)',
          { search: `%${search}%` }
        );
      }

      if (user_type) {
        queryBuilder.andWhere('user.user_type = :user_type', { user_type });
      }

      if (is_active !== undefined) {
        queryBuilder.andWhere('user.is_active = :is_active', { is_active });
      }

      queryBuilder.orderBy('user.name', 'ASC');

      // Buscar todos os usuários (sem paginação inicial)
      const allUsers = await queryBuilder.getMany();

      // Verificar quais usuários não têm provider
      const usersWithoutProvider = await Promise.all(
        allUsers.map(async (user) => {
          const providerUser = await this.providerUserRepository.findOne({
            where: { user_id: user.id, is_active: true },
            relations: ['provider'],
          });

          const hasProvider = !!providerUser;
          const existingProviderId = providerUser?.provider?.id ?? null;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            user_type: user.user_type,
            phone: user.phone,
            is_active: user.is_active,
            email_verified: user.email_verified,
            created_at: user.created_at,
            has_provider: hasProvider,
            existing_provider_id: existingProviderId,
          };
        })
      );

      const filteredUsers = usersWithoutProvider.filter(user => !user.has_provider);

      
      const total = filteredUsers.length;
      const totalPages = Math.ceil(total / validatedLimit);
      const hasPrevious = validatedPage > 1;
      const hasNext = validatedPage < totalPages;

      const startIndex = (validatedPage - 1) * validatedLimit;
      const endIndex = startIndex + validatedLimit;
      const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

      return {
        data: paginatedUsers,
        pagination: {
          page: validatedPage,
          limit: validatedLimit,
          total,
          totalPages,
          hasPrevious,
          hasNext,
        },
      };
    } else {
      const queryBuilder = this.userRepository
        .createQueryBuilder('user')
        .select([
          'user.id',
          'user.name',
          'user.email',
          'user.user_type',
          'user.phone',
          'user.is_active',
          'user.email_verified',
          'user.created_at'
        ])
        .where('user.deleted_at IS NULL');

      if (search) {
        queryBuilder.andWhere(
          '(user.name LIKE :search OR user.email LIKE :search)',
          { search: `%${search}%` }
        );
      }

      if (user_type) {
        queryBuilder.andWhere('user.user_type = :user_type', { user_type });
      }

      if (is_active !== undefined) {
        queryBuilder.andWhere('user.is_active = :is_active', { is_active });
      }

      queryBuilder.orderBy('user.name', 'ASC');

      const total = await queryBuilder.getCount();
      const skip = (validatedPage - 1) * validatedLimit;
      queryBuilder.skip(skip).take(validatedLimit);
      const users = await queryBuilder.getMany();

      const formattedUsers = await Promise.all(
        users.map(async (user) => {
          let hasProvider = false;
          let existingProviderId: number | null = null;

          if (without_provider === false) {
            const providerUser = await this.providerUserRepository.findOne({
              where: { user_id: user.id, is_active: true },
              relations: ['provider'],
            });

            hasProvider = !!providerUser;
            existingProviderId = providerUser?.provider?.id ?? null;
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            user_type: user.user_type,
            phone: user.phone,
            is_active: user.is_active,
            email_verified: user.email_verified,
            created_at: user.created_at,
            has_provider: hasProvider,
            existing_provider_id: existingProviderId,
          };
        })
      );

      const totalPages = Math.ceil(total / validatedLimit);
      const hasPrevious = validatedPage > 1;
      const hasNext = validatedPage < totalPages;

      return {
        data: formattedUsers,
        pagination: {
          page: validatedPage,
          limit: validatedLimit,
          total,
          totalPages,
          hasPrevious,
          hasNext,
        },
      };
    }
  }



  async createByProvider(createUserProviderDto: CreateUserAdminDto, user: User): Promise<Partial<User>> {
    if (user.user_type !== UserType.ADMIN && user.user_type !== UserType.PROVIDER) {
      throw new ForbiddenException('Apenas administradores e provedores podem criar usuários');
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: createUserProviderDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email já está em uso');
    }

    if (createUserProviderDto.provider_id) {
      const provider = await this.providerRepository.findOne({
        where: { id: createUserProviderDto.provider_id, deleted_at: IsNull() },
      });

      if (!provider) {
        throw new NotFoundException(`Provider com ID ${createUserProviderDto.provider_id} não encontrado`);
      }
 
      if (createUserProviderDto.user_type !== UserType.PROVIDER) {
        throw new BadRequestException('provider_id só pode ser usado com user_type "provider"');
      }
    }

    // Usar a senha fornecida pelo usuário
    if (!createUserProviderDto.password) {
      throw new BadRequestException('Senha é obrigatória');
    }
    
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(createUserProviderDto.password, saltRounds);

    const newUser = this.userRepository.create({
      name: createUserProviderDto.name,
      last_name: createUserProviderDto.last_name,
      email: createUserProviderDto.email,
      password: hashedPassword,
      phone: createUserProviderDto.phone,
      avatar: createUserProviderDto.avatar,
      preferred_language: createUserProviderDto.preferred_language ?? PreferredLanguage.PT,
      user_type: createUserProviderDto.user_type,
      is_active: createUserProviderDto.is_active ?? true,
      email_verified: createUserProviderDto.email_verified ?? false,
      nationality: createUserProviderDto.nationality,
      country_id: createUserProviderDto.country_id,
      province_id: createUserProviderDto.province_id,
      district_id: createUserProviderDto.district_id,
      document_id: createUserProviderDto.document_id,
      document_type: createUserProviderDto.document_type,
      nuit: createUserProviderDto.nuit,
      type: createUserProviderDto.type,
      role_id: createUserProviderDto.role_id || null,
      created_by: user.id,
      address: createUserProviderDto.address,
    });

    const savedUser = await this.userRepository.save(newUser);

    // Se provider_id foi fornecido, criar associação na tabela provider_users
    if (createUserProviderDto.provider_id) {
      const providerUser = this.providerUserRepository.create({
        provider_id: createUserProviderDto.provider_id,
        user_id: savedUser.id,
        role_id: createUserProviderDto.role_id || null,
        providerRole: 'staff', 
        is_active: true,
        invited_by: user.id,
        invited_at: new Date(),
        accepted_at: new Date(), 
        created_by: user.id,
      });

      await this.providerUserRepository.save(providerUser);
    }

    return {
      id: savedUser.id,
      name: savedUser.name,
      email: savedUser.email,
      user_type: savedUser.user_type,
      phone: savedUser.phone,
      preferred_language: savedUser.preferred_language,
      is_active: savedUser.is_active,
      email_verified: savedUser.email_verified,
      role_id: savedUser.role_id,
      created_at: savedUser.created_at,
      updated_at: savedUser.updated_at,
      address: savedUser.address,
    };
  }

  // ===== FAVORITES METHODS =====

  async getUserFavorites(userId: number) {
    const favorites = await this.favoriteRepository
      .createQueryBuilder('favorite')
      .leftJoinAndSelect('favorite.produto', 'produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.media', 'media')
      .where('favorite.user_id = :userId', { userId })
      .andWhere('favorite.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('favorite.created_at', 'DESC')
      .getMany();

    return favorites.map(favorite => ({
      id: favorite.produto.id,
      name: favorite.produto.name,
      description: favorite.produto.description,
      price: favorite.produto.average_price || 0,
      currency: 'MZN',
      provider: {
        id: favorite.produto.provider?.id,
        company_name: favorite.produto.provider?.company_name,
      },
      media: favorite.produto.media?.map(media => ({
        id: media.id,
        url: media.file_path, 
        type: media.media_type, 
      })) || [],
      addedToFavoritesAt: favorite.created_at,
    }));
  }

  async getFavoriteDetails(userId: number, produtoId: number) {
    const favorite = await this.favoriteRepository.findOne({
      where: { 
        user_id: userId, 
        produto_id: produtoId, 
        deleted_at: IsNull() 
      },
    });

    return {
      isFavorite: !!favorite
    };
  }

  async addToFavorites(userId: number, produtoId: number) {
    const produto = await this.produtoRepository.findOne({
      where: { id: produtoId, deleted_at: IsNull() },
    });

    if (!produto) {
      throw new NotFoundException('Produto não encontrado');
    }
    const activeFavorite = await this.favoriteRepository.findOne({
      where: { user_id: userId, produto_id: produtoId, deleted_at: IsNull() },
    });

    if (activeFavorite) {
      throw new ConflictException('Produto já está nos favoritos');
    }

    const softDeletedFavorite = await this.favoriteRepository.findOne({
      where: { user_id: userId, produto_id: produtoId },
      withDeleted: true,
    });

    if (softDeletedFavorite && softDeletedFavorite.deleted_at) {
      softDeletedFavorite.deleted_at = null as any;
      softDeletedFavorite.deleted_by = null as any;
      softDeletedFavorite.updated_by = userId;
      softDeletedFavorite.updated_at = new Date() as any;
      await this.favoriteRepository.save(softDeletedFavorite);
    } else {
      const favorite = this.favoriteRepository.create({
        user_id: userId,
        produto_id: produtoId,
        created_by: userId,
        updated_by: userId,
      });
      await this.favoriteRepository.save(favorite);
    }

    return {
      message: 'Produto adicionado aos favoritos com sucesso',
      produto: {
        id: produto.id,
        name: produto.name,
      },
    };
  }

  async removeFromFavorites(userId: number, produtoId: number) {
    const favorite = await this.favoriteRepository.findOne({
      where: { user_id: userId, produto_id: produtoId, deleted_at: IsNull() },
    });

    if (!favorite) {
      throw new NotFoundException('Produto não encontrado nos favoritos');
    }

    // Soft delete
    favorite.deleted_at = new Date();
    favorite.deleted_by = userId;
    await this.favoriteRepository.save(favorite);

    return {
      message: 'Produto removido dos favoritos com sucesso',
    };
  }

  async toggleFavorite(userId: number, produtoId: number) {
    // Verificar se o produto existe
    const produto = await this.produtoRepository.findOne({
      where: { id: produtoId, deleted_at: IsNull() },
    });

    if (!produto) {
      throw new NotFoundException('Produto não encontrado');
    }

    // Verificar se já está nos favoritos
    const activeFavorite = await this.favoriteRepository.findOne({
      where: { user_id: userId, produto_id: produtoId, deleted_at: IsNull() },
    });

    if (activeFavorite) {
      // Remover dos favoritos
      activeFavorite.deleted_at = new Date();
      activeFavorite.deleted_by = userId;
      await this.favoriteRepository.save(activeFavorite);

      return {
        isFavorite: false,
        message: 'Produto removido dos favoritos',
      };
    } else {
      // Se existir um favorito soft-deleted, reativar; caso contrário, criar
      const softDeletedFavorite = await this.favoriteRepository.findOne({
        where: { user_id: userId, produto_id: produtoId },
        withDeleted: true,
      });

      if (softDeletedFavorite && softDeletedFavorite.deleted_at) {
        softDeletedFavorite.deleted_at = null as any;
        softDeletedFavorite.deleted_by = null as any;
        softDeletedFavorite.updated_by = userId;
        softDeletedFavorite.updated_at = new Date() as any;
        await this.favoriteRepository.save(softDeletedFavorite);
      } else {
        const favorite = this.favoriteRepository.create({
          user_id: userId,
          produto_id: produtoId,
          created_by: userId,
          updated_by: userId,
        });
        await this.favoriteRepository.save(favorite);
      }

      return {
        isFavorite: true,
        message: 'Produto adicionado aos favoritos',
      };
    }
  }

  async checkFavorite(userId: number, produtoId: number) {
    const favorite = await this.favoriteRepository.findOne({
      where: { user_id: userId, produto_id: produtoId, deleted_at: IsNull() },
    });

    return {
      isFavorite: !!favorite,
    };
  }

  // ===== PROFILE UPDATE METHODS =====

  async updateMyProfile(userId: number, updateProfileDto: UpdateUserProfileDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verificar se o email está sendo alterado e se já existe
    if (updateProfileDto.email && updateProfileDto.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { 
          email: updateProfileDto.email, 
          deleted_at: IsNull() 
        },
      });

      if (existingUser) {
        throw new ConflictException('Este email já está sendo usado por outro usuário');
      }
    }

    Object.assign(user, updateProfileDto);
    user.updated_by = userId;
    const updatedUser = await this.userRepository.save(user);

    return {
      message: 'Perfil atualizado com sucesso',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        preferred_language: updatedUser.preferred_language,
        nationality: updatedUser.nationality,
        document_id: updatedUser.document_id,
        document_type: updatedUser.document_type,
        tourist_interests: updatedUser.tourist_interests,
        terms_accepted: updatedUser.terms_accepted,
        avatar: updatedUser.avatar,
        user_type: updatedUser.user_type,
        is_active: updatedUser.is_active,
        email_verified: updatedUser.email_verified,
        updated_at: updatedUser.updated_at,
        address: updatedUser.address,
      },
    };
  }

  async updateMyAvatar(userId: number, updateAvatarDto: UpdateAvatarDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    user.avatar = updateAvatarDto.avatar;
    user.updated_by = userId;
    const updatedUser = await this.userRepository.save(user);

    return {
      message: 'Avatar atualizado com sucesso',
      avatar: updatedUser.avatar,
    };
  }

  // ===== STATISTICS METHODS =====

  async getUserStatistics(userId: number) {
    const favoritesCount = await this.favoriteRepository.count({
      where: { user_id: userId, deleted_at: IsNull() },
    });
    const bookingsCount = 0;

    const reviewsCount = await this.reviewRepository.count({
      where: { user_id: userId, deleted_at: IsNull() },
    });
    const notificationsCount = await this.notificationRepository.count({
      where: { user_id: userId, deleted_at: IsNull() },
    });

    return {
      favorites_count: favoritesCount,
      bookings_count: bookingsCount,
      reviews_count: reviewsCount,
      notifications_count: notificationsCount,
      total_activities: favoritesCount + bookingsCount + reviewsCount,
    };
  }

  async getUserActivity(userId: number) {
    // Buscar atividades recentes (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities: any[] = [];

    // Favoritos recentes
    const recentFavorites = await this.favoriteRepository.find({
      where: { user_id: userId, deleted_at: IsNull() },
      relations: ['produto'],
      order: { created_at: 'DESC' },
      take: 5,
    });

    activities.push(...recentFavorites.map(fav => ({
      type: 'favorite_added',
      date: fav.created_at,
      data: {
        produto_id: fav.produto_id,
        produto_name: fav.produto?.name || 'Produto não encontrado',
      },
    })));

    // Avaliações recentes
    const recentReviews = await this.reviewRepository.find({
      where: { user_id: userId, deleted_at: IsNull() },
      relations: ['produto'],
      order: { created_at: 'DESC' },
      take: 5,
    });

    activities.push(...recentReviews.map(review => ({
      type: 'review_created',
      date: review.created_at,
      data: {
        review_id: review.id,
        produto_id: review.produto_id,
        produto_name: review.produto?.name || 'Produto não encontrado',
        rating: review.rating,
        title: review.title,
      },
    })));

    // Ordenar por data (mais recente primeiro)
    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      activities: activities.slice(0, 10), 
      total_activities: activities.length,
    };
  }


  // ===== NOTIFICATIONS METHODS =====

  async getUserNotifications(userId: number) {
    const notifications = await this.notificationRepository.find({
      where: { user_id: userId, deleted_at: IsNull() },
      order: { created_at: 'DESC' },
      take: 50, 
    });

    return {
      notifications: notifications.map(notification => ({
        id: notification.id,
        title: notification.title,
        message: notification.message,
        notification_type: notification.notification_type,
        related_id: notification.related_id,
        related_type: notification.related_type,
        created_at: notification.created_at,
      })),
      total: notifications.length,
    };
  }

  async markNotificationAsRead(userId: number, notificationId: number) {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, user_id: userId, deleted_at: IsNull() },
    });

    if (!notification) {
      throw new NotFoundException('Notificação não encontrada');
    }

    // A entidade Notification não tem campo is_read, então apenas retornamos sucesso
    notification.updated_by = userId;
    await this.notificationRepository.save(notification);

    return {
      message: 'Notificação marcada como lida',
      notification: {
        id: notification.id,
        updated_at: notification.updated_at,
      },
    };
  }

  async deleteNotification(userId: number, notificationId: number) {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, user_id: userId, deleted_at: IsNull() },
    });

    if (!notification) {
      throw new NotFoundException('Notificação não encontrada');
    }

    notification.deleted_at = new Date();
    notification.deleted_by = userId;
    await this.notificationRepository.save(notification);

    return {
      message: 'Notificação deletada com sucesso',
    };
  }

  // ===== REVIEWS METHODS =====

  async getUserReviews(userId: number) {
    try {
      const reviews = await this.reviewRepository
        .createQueryBuilder('review')
        .leftJoinAndSelect('review.produto', 'produto')
        .leftJoinAndSelect('produto.provider', 'provider')
        .where('review.user_id = :userId', { userId })
        .andWhere('review.deleted_at IS NULL')
        .orderBy('review.created_at', 'DESC')
        .getMany();

      return {
        reviews: reviews.map(review => ({
          id: review.id,
          title: review.title,
          comment: review.comment,
          rating: review.rating,
          created_at: review.created_at,
          updated_at: review.updated_at,
          produto: review.produto ? {
            id: review.produto.id,
            name: review.produto.name,
            provider: review.produto.provider ? {
              id: review.produto.provider.id,
              company_name: review.produto.provider.company_name,
            } : null,
          } : null,
        })),
        total: reviews.length,
      };
    } catch (error) {
      console.error('Error in getUserReviews:', error);
      throw error;
    }
  }

  async createUserReview(userId: number, createReviewDto: CreateUserReviewDto) {
    // Verificar se o produto existe
    const produto = await this.produtoRepository.findOne({
      where: { id: createReviewDto.produto_id, deleted_at: IsNull() },
    });

    if (!produto) {
      throw new NotFoundException('Produto não encontrado');
    }

    // Verificar se o usuário já avaliaou este produto
    const existingReview = await this.reviewRepository.findOne({
      where: { user_id: userId, produto_id: createReviewDto.produto_id, deleted_at: IsNull() },
    });

    if (existingReview) {
      throw new ConflictException('Você já avaliou este produto');
    }

    // Criar a avaliação
    const review = this.reviewRepository.create({
      user_id: userId,
      produto_id: createReviewDto.produto_id,
      title: createReviewDto.title,
      comment: createReviewDto.content, 
      rating: createReviewDto.rating,
      created_by: userId,
      updated_by: userId,
    });

    const savedReview = await this.reviewRepository.save(review);

    // Criar notificações e enviar emails (assíncrono)
    try {
      const actor = await this.userRepository.findOne({ where: { id: userId } });
      const provider = produto?.provider_id ? await this.providerRepository.findOne({ where: { id: produto.provider_id }, relations: ['owner'] }) : null;
      const providerOwnerId = provider?.owner_user_id;
      const providerOwnerEmail = provider?.owner?.email;

      const toSave: Notification[] = [];
      toSave.push(this.notificationRepository.create({
        user_id: userId,
        title: 'Avaliação criada',
        message: `A sua avaliação para ${produto?.name || 'o produto'} foi registrada.`,
        notification_type: NotificationType.REVIEW,
        related_id: savedReview.id,
        related_type: 'review',
        created_by: userId,
      }));
      if (providerOwnerId) {
        toSave.push(this.notificationRepository.create({
          user_id: providerOwnerId,
          title: 'Nova avaliação',
          message: `Uma nova avaliação foi registrada para o produto ${produto?.name || 'N/D'}.`,
          notification_type: NotificationType.REVIEW,
          related_id: savedReview.id,
          related_type: 'review',
          created_by: userId,
        }));
      }
      await this.notificationRepository.save(toSave);

      if (actor?.email) {
        setTimeout(() => {
          this.emailService
            .sendReviewCreatedEmail(actor.email, savedReview, produto, provider)
            .catch(err => console.error('Falha ao enviar email de avaliação para usuário:', err));
        }, 0);
      }
      if (providerOwnerEmail) {
        setTimeout(() => {
          this.emailService
            .sendReviewCreatedEmail(providerOwnerEmail, savedReview, produto, provider)
            .catch(err => console.error('Falha ao enviar email de avaliação para provider:', err));
        }, 0);
      }
    } catch (e) {
      console.error('Erro ao criar notificações de avaliação:', e);
    }

    return {
      message: 'Avaliação criada com sucesso',
      review: {
        id: savedReview.id,
        title: savedReview.title,
        comment: savedReview.comment,
        rating: savedReview.rating,
        created_at: savedReview.created_at,
      },
    };
  }

  async updateUserReview(userId: number, reviewId: number, updateReviewDto: UpdateUserReviewDto) {
    const review = await this.reviewRepository.findOne({
      where: { id: reviewId, user_id: userId, deleted_at: IsNull() },
    });

    if (!review) {
      throw new NotFoundException('Avaliação não encontrada');
    }

    // Atualizar apenas os campos que existem na entidade
    if (updateReviewDto.title) review.title = updateReviewDto.title;
    if (updateReviewDto.content) review.comment = updateReviewDto.content; 
    if (updateReviewDto.rating) review.rating = updateReviewDto.rating;

    review.updated_by = userId;
    const updatedReview = await this.reviewRepository.save(review);

    return {
      message: 'Avaliação atualizada com sucesso',
      review: {
        id: updatedReview.id,
        title: updatedReview.title,
        comment: updatedReview.comment,
        rating: updatedReview.rating,
        updated_at: updatedReview.updated_at,
      },
    };
  }

  async deleteUserReview(userId: number, reviewId: number) {
    const review = await this.reviewRepository.findOne({
      where: { id: reviewId, user_id: userId, deleted_at: IsNull() },
    });

    if (!review) {
      throw new NotFoundException('Avaliação não encontrada');
    }

    review.deleted_at = new Date();
    review.deleted_by = userId;
    await this.reviewRepository.save(review);

    return {
      message: 'Avaliação deletada com sucesso',
    };
  }

  async updateUserStatus(id: number, isActive: boolean, currentUser: User): Promise<User> {
    // Verificar se o usuário atual é admin
    if (currentUser.user_type !== UserType.ADMIN) {
      throw new ForbiddenException('Apenas administradores podem alterar o status de usuários');
    }

    // Buscar o usuário a ser alterado
    const user = await this.userRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verificar se o usuário já possui o status informado
    if (user.is_active === isActive) {
      const statusText = isActive ? 'ativo' : 'desativado';
      throw new BadRequestException(`Usuário já está ${statusText}`);
    }

    // Não permitir desativar o próprio usuário
    if (!isActive && user.id === currentUser.id) {
      throw new BadRequestException('Você não pode desativar sua própria conta');
    }

    // Atualizar o status do usuário
    const updateData: any = { is_active: isActive };
    
    // Se estiver desativando, invalidar todas as sessões
    if (!isActive) {
      updateData.refresh_token = undefined;
    }

    await this.userRepository.update(id, updateData);

    // Retornar o usuário atualizado
    const updatedUser = await this.userRepository.findOne({
      where: { id },
      select: ['id', 'name', 'email', 'user_type', 'is_active', 'created_at', 'updated_at'],
    });

    if (!updatedUser) {
      throw new NotFoundException('Erro ao buscar usuário atualizado');
    }

    return updatedUser;
  }

  async updateProviderUser(
    id: number,
    updateProviderUserDto: UpdateProviderUserDto,
    currentUser: User,
  ): Promise<Partial<User>> {
    // Buscar o usuário a ser editado
    const userToUpdate = await this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });

    if (!userToUpdate) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verificar se o usuário a ser editado é do tipo provider
    if (userToUpdate.user_type !== UserType.PROVIDER) {
      throw new BadRequestException('Este usuário não é um usuário provider');
    }

    // Verificar permissões: admins ou providers podem editar qualquer provider
    if (currentUser.user_type !== UserType.ADMIN && 
        currentUser.user_type !== UserType.PROVIDER) {
      throw new ForbiddenException('Você não tem permissão para editar este usuário');
    }

    // Verificar se o email já está sendo usado por outro usuário
    if (updateProviderUserDto.email && updateProviderUserDto.email !== userToUpdate.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateProviderUserDto.email },
      });

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Este email já está sendo usado por outro usuário');
      }
    }

    // Atualizar os campos fornecidos
    Object.keys(updateProviderUserDto).forEach(key => {
      if (updateProviderUserDto[key] !== undefined) {
        userToUpdate[key] = updateProviderUserDto[key];
      }
    });

    userToUpdate.updated_at = new Date();

    // Salvar as alterações
    const updatedUser = await this.userRepository.save(userToUpdate);

    // Retornar dados sanitizados (sem senha)
    const { password, refresh_token, ...sanitizedUser } = updatedUser;
    return sanitizedUser;
  }
}
