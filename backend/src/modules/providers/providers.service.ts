import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ImageUtils } from '../produtos/utils/image-utils';
import { DocumentUtils } from './utils/document-utils';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, In, Not, DataSource } from 'typeorm';
import { Provider, ProviderStatus } from '../../entities/provider.entity';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ProviderFilterDto } from './dto/provider-filter.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { User, UserType } from '../../entities/user.entity';
import { ProviderStatusResponseDto } from './dto/provider-status-response.dto';
import { ProviderUser, ProviderUserRole } from '../../entities/provider-user.entity';
import { Role } from '../../entities/role.entity';
import { ProviderDetailedInfoDto } from './dto/provider-detailed-info.dto';
import { ProviderStatsDto } from './dto/provider-stats.dto';
import { ProviderPublicInfoDto } from './dto/provider-public-info.dto';
import { Produtos } from '../../entities/produto.entity';
import { Review } from '../../entities/review.entity';
import { Booking } from '../../entities/booking.entity';
import { Favorite } from '../../entities/favorite.entity';
import { AccountAccessRequest, RequestType, RequestStatus } from '../../entities/account-access-request.entity';
import { ProviderRequest, ProviderRequestStatus } from '../../entities/provider-request.entity';
import { CreateProviderFromRequestDto } from './dto/create-provider-from-request.dto';
import { AssignUsersToProviderDto } from './dto/assign-users-to-provider.dto';
import { UpdateProviderStatusDto } from './dto/update-provider-status.dto';
import { AssociateUserToProviderDto } from './dto/associate-user-to-provider.dto';
import { ApproveProviderDto, ApproveStatus } from './dto/approve-provider.dto';
import { ResourceAlreadyExistsException } from '../../common/exceptions/business.exceptions';

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);
  constructor(
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(Produtos)
    private produtosRepository: Repository<Produtos>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Favorite)
    private favoriteRepository: Repository<Favorite>,
    @InjectRepository(AccountAccessRequest)
    private accountAccessRequestRepository: Repository<AccountAccessRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ProviderRequest)
    private providerRequestRepository: Repository<ProviderRequest>,
    private dataSource: DataSource,
  ) {}

  async create(createProviderDto: CreateProviderDto, user: User): Promise<Provider> {
    if ('is_verified' in createProviderDto) {
      if (user.user_type !== UserType.ADMIN) {
        throw new ForbiddenException('Apenas administradores podem definir o status de verificação de providers');
      }
    }

    let ownerUserId: number | null;
    
    if (user.user_type === UserType.ADMIN) {
      if (createProviderDto.owner_user_id) {
        const targetUser = await this.userRepository.findOne({
          where: { id: createProviderDto.owner_user_id }
        });
        
        if (!targetUser) {
          throw new NotFoundException('Usuário especificado não encontrado');
        }
        
        const existingProviderUser = await this.providerUserRepository.findOne({
          where: { user_id: targetUser.id, is_active: true },
        });

        if (existingProviderUser) {
          throw new ForbiddenException('Usuário especificado já possui um provider associado');
        }
        
        ownerUserId = createProviderDto.owner_user_id;
      } else {
        ownerUserId = null;
      }
    } else {
      ownerUserId = user.id;
    }

    if (createProviderDto.nuit) {
      const existing = await this.providerRepository.findOne({
        where: { nuit: createProviderDto.nuit, deleted_at: IsNull() },
        select: ['id'],
      });
      if (existing) {
        throw new ResourceAlreadyExistsException('Provider', 'nuit', createProviderDto.nuit);
      }
    }
    if (createProviderDto.company_phone) {
      const existing = await this.providerRepository.findOne({
        where: { company_phone: createProviderDto.company_phone, deleted_at: IsNull() },
        select: ['id'],
      });
      if (existing) {
        throw new ResourceAlreadyExistsException('Provider', 'company_phone', createProviderDto.company_phone);
      }
    }
    if (createProviderDto.company_email) {
      const existing = await this.providerRepository.findOne({
        where: { company_email: createProviderDto.company_email, deleted_at: IsNull() },
        select: ['id'],
      });
      if (existing) {
        throw new ResourceAlreadyExistsException('Provider', 'company_email', createProviderDto.company_email);
      }
    }

    const isVerified = user.user_type === UserType.ADMIN && createProviderDto['is_verified'] === true;

    const providerCreateData: Partial<Provider> = {
      ...createProviderDto,
      owner_user_id: ownerUserId,
      is_verified: isVerified,
      status: ProviderStatus.PENDING,
    };

    if (typeof createProviderDto.logo_photo === 'string') {
      const lp = createProviderDto.logo_photo.trim();
      const looksLikeBase64 = lp.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lp);
      if (looksLikeBase64) {
        delete providerCreateData.logo_photo;
      }
    }
    if (typeof createProviderDto.logo === 'string') {
      const lg = createProviderDto.logo.trim();
      const looksLikeBase64 = lg.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lg);
      if (looksLikeBase64) {
        delete providerCreateData.logo;
      }
    }

    if (typeof createProviderDto.license_copy === 'string') {
      const lc = createProviderDto.license_copy.trim();
      if (DocumentUtils.isBase64Document(lc)) {
        delete providerCreateData.license_copy;
      }
    }

    if (createProviderDto.attached_documents && typeof createProviderDto.attached_documents === 'object') {
      const docs = createProviderDto.attached_documents;
      const hasBase64Doc = Object.values(docs).some((value) => typeof value === 'string' && DocumentUtils.isBase64Document(value));
      if (hasBase64Doc) {
        delete providerCreateData.attached_documents;
      }
    }

    return this.dataSource.transaction(async (manager) => {
      const provider = manager.create(Provider, providerCreateData);
      const savedProvider = await manager.save(provider);

      let ownerRole = await manager.findOne(Role, {
        where: { type: 'Owner' },
      });

      if (!ownerRole) {
        ownerRole = manager.create(Role, {
          type: 'Owner',
          designation: 'Proprietário do provider',
        });
        ownerRole = await manager.save(ownerRole);
      }

      if (ownerUserId) {
        const providerUser = manager.create(ProviderUser, {
          provider_id: savedProvider.id,
          user_id: ownerUserId,
          role_id: ownerRole.id,
          is_active: true,
          invited_at: new Date(),
          accepted_at: new Date(),
        });

        await manager.save(providerUser);
      }

      if (!isVerified) {
        const accessRequest = manager.create(AccountAccessRequest, {
          request_type: RequestType.PROVIDER_ACCESS,
          reason: `Solicitação de aprovação para o provider: ${savedProvider.company_name}`,
          requested_by_id: ownerUserId || user.id,
          provider_id: savedProvider.id,
          status: RequestStatus.PENDING,
        });

        await manager.save(accessRequest);
      }

      try {
        const updates: Partial<Provider> = {};

        if (createProviderDto.logo_photo && typeof createProviderDto.logo_photo === 'string') {
          const lp = createProviderDto.logo_photo.trim();
          const looksLikeBase64 = lp.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lp);
          if (looksLikeBase64) {
            const { base64Image } = ImageUtils.processBase64Image(lp);
            const lpBuffer = Buffer.from(base64Image, 'base64');
            const maxImageSize = 5 * 1024 * 1024;
            if (lpBuffer.length > maxImageSize) {
              throw new BadRequestException('Imagem logo_photo muito grande. Máximo 5MB');
            }
            const filePath = await ImageUtils.saveBase64Image(lp, savedProvider.id, Date.now());
            updates.logo_photo = filePath;
          }
        }

        if (createProviderDto.logo && typeof createProviderDto.logo === 'string') {
          const lg = createProviderDto.logo.trim();
          const looksLikeBase64 = lg.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lg);
          if (looksLikeBase64) {
            const { base64Image } = ImageUtils.processBase64Image(lg);
            const lgBuffer = Buffer.from(base64Image, 'base64');
            const maxImageSize = 5 * 1024 * 1024;
            if (lgBuffer.length > maxImageSize) {
              throw new BadRequestException('Imagem logo muito grande. Máximo 5MB');
            }
            const filePath = await ImageUtils.saveBase64Image(lg, savedProvider.id, Date.now());
            updates.logo = filePath;
          }
        }

        if (createProviderDto.attached_documents && typeof createProviderDto.attached_documents === 'object') {
          try {
            const processedDocs = await DocumentUtils.processAttachedDocuments(
              createProviderDto.attached_documents,
              savedProvider.id
            );
            updates.attached_documents = processedDocs;
          } catch (docError) {
            throw new BadRequestException(docError.message || 'Erro ao processar documentos anexos');
          }
        }

        if (createProviderDto.license_copy && DocumentUtils.isBase64Document(createProviderDto.license_copy)) {
          try {
            const licensePath = await DocumentUtils.processLicenseCopy(
              createProviderDto.license_copy,
              savedProvider.id
            );
            if (licensePath) {
              updates.license_copy = licensePath;
            }
          } catch (docError) {
            throw new BadRequestException(docError.message || 'Erro ao processar cópia da licença');
          }
        }

        if (Object.keys(updates).length > 0) {
          await manager.update(Provider, savedProvider.id, updates);
          const finalProvider = await manager.findOne(Provider, { where: { id: savedProvider.id } });
          return finalProvider as Provider;
        }
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
        throw new BadRequestException(error.message || 'Erro ao processar dados base64');
      }

      return savedProvider;
    });
  }

  async findAll(filterDto: ProviderFilterDto): Promise<PaginatedResponseDto<Provider>> {
    const { page = 1, limit = 10, company_name, is_verified, address, latitude, longitude, sort_by = 'company_name', sort_order = 'ASC' } = filterDto;
    
    // Construir query builder
    const queryBuilder = this.providerRepository
      .createQueryBuilder('provider')
      .leftJoinAndSelect('provider.owner', 'owner')
      .where('provider.deleted_at IS NULL');

    // Aplicar filtros
    if (company_name) {
      queryBuilder.andWhere('provider.company_name LIKE :company_name', { 
        company_name: `%${company_name}%` 
      });
    }

    if (is_verified !== undefined) {
      queryBuilder.andWhere('provider.is_verified = :is_verified', { is_verified });
    }

    if (address) {
      queryBuilder.andWhere('provider.address LIKE :address', { 
        address: `%${address}%` 
      });
    }

    if (latitude) {
      const latValue = parseFloat(latitude);
      if (!isNaN(latValue)) {
        // Busca em uma faixa de ±0.1 graus (aproximadamente 11km)
        queryBuilder.andWhere('provider.latitude BETWEEN :latMin AND :latMax', {
          latMin: latValue - 0.1,
          latMax: latValue + 0.1,
        });
      }
    }

    if (longitude) {
      const lngValue = parseFloat(longitude);
      if (!isNaN(lngValue)) {
        // Busca em uma faixa de ±0.1 graus (aproximadamente 11km)
        queryBuilder.andWhere('provider.longitude BETWEEN :lngMin AND :lngMax', {
          lngMin: lngValue - 0.1,
          lngMax: lngValue + 0.1,
        });
      }
    }

    queryBuilder.orderBy(`provider.${sort_by}`, sort_order);

    const total = await queryBuilder.getCount();

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const data = await queryBuilder.getMany();

    const sanitizedData = data.map((provider) => {
      if (!provider.owner) {
        return provider;
      }

      const { owner, ...rest } = provider as any;

      return {
        ...rest,
        owner: {
          id: owner.id,
          name: owner.name,
          email: owner.email,
          phone: owner.phone,
          avatar: owner.avatar,
        },
      };
    });

    const totalPages = Math.ceil(total / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      data: sanitizedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasPrevious,
        hasNext,
      },
    };
  }

  async findOne(id: number): Promise<Provider> {
    const provider = await this.providerRepository.findOne({
      where: { id: id, deleted_at: IsNull() },
    });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${id} não encontrado`);
    }

    return provider;
  }

  async findByUserId(userId: number): Promise<Provider | null> {
    const provider = await this.providerRepository.findOne({
      where: { owner_user_id: userId, deleted_at: IsNull() },
      relations: ['owner'],
    });

    return provider;
  }

  async findByUserEmail(email: string): Promise<Provider | null> {
    const provider = await this.providerRepository
      .createQueryBuilder('provider')
      .leftJoinAndSelect('provider.owner', 'owner')
      .where('owner.email = :email', { email })
      .andWhere('provider.deleted_at IS NULL')
      .getOne();

    return provider;
  }

  async findPendingApproval(): Promise<Provider[]> {
    const providers = await this.providerRepository
      .createQueryBuilder('provider')
      .leftJoinAndSelect('provider.owner', 'owner')
      .where('provider.is_verified = :isVerified', { isVerified: false })
      .andWhere('provider.deleted_at IS NULL')
      .orderBy('provider.created_at', 'ASC')
      .getMany();

    return providers;
  }

  async findByUserIdWithStatus(userId: number): Promise<ProviderStatusResponseDto | null> {
    const provider = await this.findByUserId(userId);
    if (!provider) return null;

    return this.formatProviderStatus(provider);
  }

  async findByUserEmailWithStatus(email: string): Promise<ProviderStatusResponseDto | null> {
    const provider = await this.findByUserEmail(email);
    if (!provider) return null;

    return this.formatProviderStatus(provider);
  }

  async findPendingApprovalWithStatus(): Promise<ProviderStatusResponseDto[]> {
    const providers = await this.findPendingApproval();
    return providers.map(provider => this.formatProviderStatus(provider));
  }

  private formatProviderStatus(provider: Provider): ProviderStatusResponseDto {
    const status = provider.is_verified ? 'APROVADO' : 'PENDENTE_APROVAÇÃO';
    
    return {
      id: provider.id,
      company_name: provider.company_name,
      company_email: provider.company_email,
      is_verified: provider.is_verified,
      verification_date: provider.verification_date,
      created_at: provider.created_at,
      status: status,
      owner: {
        id: provider.owner.id,
        name: provider.owner.name,
        email: provider.owner.email,
      },
    };
  }

  async getUserProviderStatus(user: User): Promise<{
    user: {
      id: number;
      name: string;
      email: string;
      user_type: string;
    };
    has_provider: boolean;
    provider_status: ProviderStatusResponseDto | null;
    can_create_provider: boolean;
  }> {
    // Buscar provider associado ao usuário
    const providerUser = await this.providerUserRepository.findOne({
      where: { user_id: user.id, is_active: true },
      relations: ['provider', 'provider.owner', 'role'],
    });

    const hasProvider = !!providerUser;
    let providerStatus: ProviderStatusResponseDto | null = null;
    let canCreateProvider = false;

    if (hasProvider) {
      providerStatus = this.formatProviderStatus(providerUser.provider);
    } else {
      // Verificar se pode criar provider (apenas se for do tipo provider e não tiver provider associado)
      canCreateProvider = user.user_type === UserType.PROVIDER;
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        user_type: user.user_type,
      },
      has_provider: hasProvider,
      provider_status: providerStatus,
      can_create_provider: canCreateProvider,
    };
  }

  async update(
    id: number,
    updateProviderDto: UpdateProviderDto,
    user?: User,
  ): Promise<Provider> {
    const provider = await this.findOne(id);

    // Se o provider estiver rejeitado e houver qualquer alteração, voltar para pendente para ser verificado novamente
    if (provider.status === ProviderStatus.REJECTED && Object.keys(updateProviderDto).length > 0) {
      provider.status = ProviderStatus.PENDING;
      provider.is_verified = false;
    }
    
    // Separar campos de documentos/imagens para processamento especial
    const { 
      attached_documents, 
      license_copy, 
      logo, 
      logo_photo, 
      ...otherFields 
    } = updateProviderDto;

    // Atualizar campos simples
    Object.assign(provider, otherFields);

    // Processar uploads de imagens (logo e logo_photo)
    try {
      // logo_photo
      if (logo_photo && typeof logo_photo === 'string') {
        const lp = logo_photo.trim();
        const looksLikeBase64 = lp.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lp);
        if (looksLikeBase64) {
          const { base64Image } = ImageUtils.processBase64Image(lp);
          const lpBuffer = Buffer.from(base64Image, 'base64');
          const maxImageSize = 5 * 1024 * 1024;
          if (lpBuffer.length > maxImageSize) {
            throw new BadRequestException('Imagem logo_photo muito grande. Máximo 5MB');
          }
          // Remover imagem antiga se existir
          if (provider.logo_photo) {
            const oldPath = path.resolve(process.cwd(), provider.logo_photo);
            if (fs.existsSync(oldPath)) {
              await fs.promises.unlink(oldPath);
            }
          }
          const filePath = await ImageUtils.saveBase64Logo(lp, provider.id);
          provider.logo_photo = filePath;
        } else {
          // Se não é base64, é um caminho existente - manter
          provider.logo_photo = logo_photo;
        }
      }

      // logo
      if (logo && typeof logo === 'string') {
        const lg = logo.trim();
        const looksLikeBase64 = lg.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(lg);
        if (looksLikeBase64) {
          const { base64Image } = ImageUtils.processBase64Image(lg);
          const lgBuffer = Buffer.from(base64Image, 'base64');
          const maxImageSize = 5 * 1024 * 1024;
          if (lgBuffer.length > maxImageSize) {
            throw new BadRequestException('Imagem logo muito grande. Máximo 5MB');
          }
          
          if (provider.logo) {
            const oldPath = path.resolve(process.cwd(), provider.logo);
            if (fs.existsSync(oldPath)) {
              await fs.promises.unlink(oldPath);
            }
          }
          const filePath = await ImageUtils.saveBase64Logo(lg, provider.id);
          provider.logo = filePath;
        } else {
          // Se não é base64, é um caminho existente - manter
          provider.logo = logo;
        }
      }

      // Processar documentos anexos (attached_documents)
      if (attached_documents && typeof attached_documents === 'object') {
        const processedDocs = await DocumentUtils.processAttachedDocuments(
          attached_documents,
          provider.id,
          provider.attached_documents // Passar documentos existentes para gerenciar remoção
        );
        provider.attached_documents = processedDocs;
      }

      // Processar cópia da licença (license_copy)
      if (license_copy !== undefined) {
        if (license_copy && typeof license_copy === 'string') {
          const licensePath = await DocumentUtils.processLicenseCopy(
            license_copy,
            provider.id,
            provider.license_copy 
          );
          if (licensePath) {
            provider.license_copy = licensePath;
          }
        } else if (license_copy === null || license_copy === '') {
          if (provider.license_copy) {
            await DocumentUtils.deleteDocument(provider.license_copy);
            (provider as any).license_copy = null;
          }
        }
      }

    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message || 'Erro ao processar uploads');
    }

  
    if (user) {
      provider.updated_by = user.id;
    }
    provider.updated_at = new Date();

    return await this.providerRepository.save(provider);
  }

  async updateStatus(
    id: number,
    updateProviderStatusDto: UpdateProviderStatusDto,
    user: User,
  ): Promise<Provider> {
    // Verificar se o provider existe
    const provider = await this.providerRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${id} não encontrado`);
    }

    // Verificar se o usuário é admin
    if (user.user_type !== UserType.ADMIN && user.user_type !== UserType.SUPERADMIN) {
      throw new ForbiddenException('Apenas administradores podem alterar o status de providers');
    }

    // Atualizar o status
    provider.is_active = updateProviderStatusDto.is_active;
    provider.updated_by = user.id;
    provider.updated_at = new Date();

    return await this.providerRepository.save(provider);
  }

  async remove(id: number): Promise<void> {
    const provider = await this.findOne(id);
    provider.deleted_at = new Date();
    await this.providerRepository.save(provider);
  }

  async getDetailedInfo(providerId: number): Promise<ProviderDetailedInfoDto> {
    const provider = await this.providerRepository.findOne({
      where: { id: providerId, deleted_at: IsNull() },
      relations: ['owner'],
    });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${providerId} não encontrado`);
    }

    // Buscar estatísticas de produtos
    const produtos = await this.produtosRepository.find({
      where: { provider_id: providerId, deleted_at: IsNull() },
    });

    const totalProdutos = produtos.length;
    const produtosPublicados = produtos.filter(p => p.is_approved && p.is_available).length;
    const produtosPendentes = produtos.filter(p => !p.is_approved && !p.rejection_reason).length;
    const produtosRascunho = produtos.filter(p => !p.is_approved && !p.is_available).length;
    const produtosRejeitados = produtos.filter(p => !p.is_approved && p.rejection_reason).length;

    // Buscar estatísticas de reviews
    const reviews = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoin('review.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getMany();

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0 
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 100) / 100 
      : 0;

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(review => {
      ratingDistribution[review.rating]++;
    });


    const bookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoin('booking.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getMany();

    const totalBookings = bookings.length;
    const totalRevenue = bookings.reduce((sum, booking) => sum + (booking.total_price || 0), 0);

    
    const totalViews = produtos.reduce((sum, produto) => sum + (produto['views'] || 0), 0);
    const totalFavorites = await this.favoriteRepository
      .createQueryBuilder('favorite')
      .leftJoin('favorite.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('favorite.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getCount();

    // Buscar produtos recentes
    const recentProdutos = await this.produtosRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.city', 'city')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('produto.created_at', 'DESC')
      .take(5)
      .getMany();

    // Buscar reviews recentes
    const recentReviews = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.user', 'user')
      .leftJoinAndSelect('review.produto', 'produto')
      .leftJoin('produto.provider', 'provider')
      .where('provider.id = :providerId', { providerId })
      .andWhere('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('review.created_at', 'DESC')
      .take(5)
      .getMany();

    
    const recentProdutosDetails = await Promise.all(
      recentProdutos.map(async (produto) => {
        const favorites = await this.favoriteRepository
          .createQueryBuilder('favorite')
          .leftJoin('favorite.produto', 'produto')
          .where('produto.id = :produtoId', { produtoId: produto.id })
          .andWhere('favorite.deleted_at IS NULL')
          .getCount();

        const bookingsCount = await this.bookingRepository
          .createQueryBuilder('booking')
          .leftJoin('booking.produto', 'produto')
          .where('produto.id = :produtoId', { produtoId: produto.id })
          .andWhere('booking.deleted_at IS NULL')
          .getCount();

        return {
          id: produto.id,
          name: produto.name,
          slug: produto.slug,
          short_description: produto.short_description ?? null,
          average_price: produto.average_price ?? null,
          is_approved: produto.is_approved,
          created_at: produto.created_at,
          views: (produto as any).views ?? 0,
          favorites,
          bookings: bookingsCount,
        };
      })
    );

    // Mapear detalhes das reviews recentes
    const recentReviewsDetails = recentReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title ?? null,
      comment: r.comment ?? null,
      created_at: r.created_at,
      user: {
        id: r.user.id,
        name: r.user.name,
        avatar: r.user.avatar ?? null,
      },
      produto: {
        id: r.produto.id,
        name: r.produto.name,
        slug: r.produto.slug,
      },
    }));

    return {
      id: provider.id,
      company_name: provider.company_name,
      description: provider.description,
      company_phone: provider.company_phone,
      company_email: provider.company_email,
      website: provider.website,
      logo: provider.logo,
      address: provider.address,
      latitude: provider.latitude,
      longitude: provider.longitude,
      tax_number: provider.tax_number,
      terms_conditions: provider.terms_conditions,
      admin_notes: provider.admin_notes,
      is_verified: provider.is_verified,
      status: provider.status,
      is_active: provider.is_active,
      verification_date: provider.verification_date,
      created_at: provider.created_at,
      owner: {
        id: provider.owner.id,
        name: provider.owner.name,
        email: provider.owner.email,
        phone: provider.owner.phone ?? null,
        avatar: provider.owner.avatar ?? null,
      },
      stats: {
        total_produtos: totalProdutos,
        produtos_publicados: produtosPublicados,
        produtos_pendentes: produtosPendentes,
        produtos_rascunho: produtosRascunho,
        produtos_rejeitados: produtosRejeitados,
        total_reviews: totalReviews,
        average_rating: averageRating,
        total_bookings: totalBookings,
        total_views: totalViews,
        total_favorites: totalFavorites,
        total_revenue: totalRevenue,
      },
      rating_distribution: ratingDistribution,
      recent_produtos: recentProdutosDetails,
      recent_reviews: recentReviewsDetails,
    };
  }

  async getProviderStats(providerId: number): Promise<ProviderStatsDto> {
    // Buscar provider
    const provider = await this.providerRepository.findOne({
        where: { id: providerId, deleted_at: IsNull() },
      });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${providerId} não encontrado`);
    }

    // Buscar todos os produtos do provider
    const produtos = await this.produtosRepository.find({
      where: { provider_id: providerId, deleted_at: IsNull() },
    });

    const totalPostagens = produtos.length;
    const postagensPublicadas = produtos.filter(p => p.is_approved && p.is_available).length;
    const postagensPendentes = produtos.filter(p => !p.is_approved && !p.rejection_reason).length;
    const postagensRascunho = produtos.filter(p => !p.is_approved && !p.is_available).length;
    const postagensRejeitadas = produtos.filter(p => !p.is_approved && p.rejection_reason).length;

    // Calcular total de visualizações (simulado - você pode implementar conforme sua estrutura)
    const totalVisualizacoes = produtos.reduce((sum, produto) => sum + (produto['views'] || 0), 0);

    const totalFavoritados = await this.favoriteRepository
      .createQueryBuilder('favorite')
      .leftJoin('favorite.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('favorite.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getCount();

    // Calcular total de reservas
    const totalReservas = await this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoin('booking.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getCount();

    // Calcular total de reviews
    const totalReviews = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoin('review.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getCount();

  
    const ratingResult = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .leftJoin('review.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getRawOne();

    const ratingMedio = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

    // Calcular receita total
    const receitaResult = await this.bookingRepository
      .createQueryBuilder('booking')
      .select('SUM(booking.total_price)', 'total')
      .leftJoin('booking.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getRawOne();

    const receitaTotal = receitaResult?.total ? parseFloat(receitaResult.total) : 0;

    return {
      provider_id: provider.id,
      company_name: provider.company_name,
      total_postagens: totalPostagens,
      total_visualizacoes: totalVisualizacoes,
      total_favoritados: totalFavoritados,
      total_reservas: totalReservas,
      postagens_publicadas: postagensPublicadas,
      postagens_pendentes: postagensPendentes,
      postagens_rascunho: postagensRascunho,
      postagens_rejeitadas: postagensRejeitadas,
      total_reviews: totalReviews,
      rating_medio: ratingMedio,
      receita_total: receitaTotal,
      ultima_atualizacao: new Date(),
    };
  }

  async getProviderPublicInfo(providerId: number): Promise<ProviderPublicInfoDto> {
    // Buscar provider
    const provider = await this.providerRepository.findOne({
        where: { id: providerId, deleted_at: IsNull() },
      });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${providerId} não encontrado`);
    }

    // Buscar produtos aprovados e disponíveis
    const produtos = await this.produtosRepository.find({
      where: { 
        provider_id: providerId, 
        is_approved: true, 
        is_available: true, 
        deleted_at: IsNull() 
      },
    });

    // Buscar produtos em destaque
    const featuredProducts = await this.produtosRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL AND media.is_primary = 1')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.is_featured = :isFeatured', { isFeatured: true })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('produto.created_at', 'DESC')
      .take(6)
      .getMany();

    // Calcular estatísticas
    const totalReviews = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoin('review.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.deleted_at IS NULL')
      .andWhere('review.deleted_at IS NULL')
      .getCount();

    const ratingResult = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .leftJoin('review.produto', 'produto')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.deleted_at IS NULL')
      .andWhere('review.deleted_at IS NULL')
      .getRawOne();

    const averageRating = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

    // Formatar produtos em destaque
    const formattedFeaturedProducts = await Promise.all(
      featuredProducts.map(async (produto) => {
        const reviews = await this.reviewRepository.count({
          where: { produto_id: produto.id, deleted_at: IsNull() }
        });

        const ratingResult = await this.reviewRepository
          .createQueryBuilder('review')
          .select('AVG(review.rating)', 'average')
          .where('review.produto_id = :produtoId', { produtoId: produto.id })
          .andWhere('review.deleted_at IS NULL')
          .getRawOne();

        const averageRating = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

        return {
          id: produto.id,
          name: produto.name,
          slug: produto.slug,
          short_description: produto.short_description,
          average_price: produto.average_price,
          primary_image: produto.media?.[0]?.file_path || null,
          average_rating: averageRating,
          total_reviews: reviews,
        };
      })
    );

    return {
      id: provider.id,
      company_name: provider.company_name,
      description: provider.description,
      company_phone: provider.company_phone,
      company_email: provider.company_email,
      website: provider.website,
      logo: provider.logo,
      address: provider.address,
      latitude: provider.latitude,
      longitude: provider.longitude,
      is_verified: provider.is_verified,
      created_at: provider.created_at,
      stats: {
        total_produtos: produtos.length,
        total_reviews: totalReviews,
        average_rating: averageRating,
      },
      featured_products: formattedFeaturedProducts,
    };
  }

  async getProviderPublicProducts(providerId: number, page: number = 1, limit: number = 10): Promise<PaginatedResponseDto<any>> {
    // Verificar se o provider existe
    const provider = await this.providerRepository.findOne({
      where: { id: providerId, deleted_at: IsNull() },
    });

    if (!provider) {
      throw new NotFoundException(`Provider com ID ${providerId} não encontrado`);
    }

    // Buscar produtos aprovados e disponíveis
    const queryBuilder = this.produtosRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('produto.created_at', 'DESC');

    // Contar total
    const total = await queryBuilder.getCount();

    // Aplicar paginação
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const produtos = await queryBuilder.getMany();

    const formattedProdutos = await Promise.all(
      produtos.map(async (produto) => {
        // Buscar estatísticas básicas
        const reviews = await this.reviewRepository.count({
          where: { produto_id: produto.id, deleted_at: IsNull() }
        });

        const bookings = await this.bookingRepository.count({
          where: { produto_id: produto.id, deleted_at: IsNull() }
        });

        const favorites = await this.favoriteRepository.count({
          where: { produto_id: produto.id, deleted_at: IsNull() }
        });

        const ratingResult = await this.reviewRepository
          .createQueryBuilder('review')
          .select('AVG(review.rating)', 'average')
          .where('review.produto_id = :produtoId', { produtoId: produto.id })
          .andWhere('review.deleted_at IS NULL')
          .getRawOne();

        const averageRating = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

        return {
          id: produto.id,
          name: produto.name,
          short_description: produto.short_description,
          description: produto.description,
          address: produto.address,
          average_price: produto.average_price,
          average_duration: produto.average_duration,
          type: produto.type,
          created_at: produto.created_at,
          stats: {
            reviews: reviews,
            bookings: bookings,
            favorites: favorites,
            average_rating: averageRating,
          },
          category: {
            id: produto.category.id,
            name: produto.category.name,
          },
          district: produto.district ? {
            id: produto.district.id,
            name: produto.district.name,
          } : null,
          city: produto.city ? {
            id: produto.city.id,
            name: produto.city.name,
          } : null,
          images: produto.media.map(img => ({
            id: img.id,
            url: img.file_path,
            is_main: img.is_primary === 1,
          })),
        };
      })
    );

    // Calcular informações de paginação
    const totalPages = Math.ceil(total / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      data: formattedProdutos,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasPrevious,
        hasNext,
      },
    };
  }

  async findForSelection(filterDto: any): Promise<PaginatedResponseDto<any>> {
    const { 
      page = 1, 
      limit = 10, 
      search, 
      is_verified 
    } = filterDto;

    const validatedLimit = Math.min(Math.max(1, limit), 50);
    const validatedPage = Math.max(1, page);

    const queryBuilder = this.providerRepository
      .createQueryBuilder('provider')
      .leftJoinAndSelect('provider.owner', 'owner')
      .select([
        'provider.id',
        'provider.company_name',
        'provider.owner_user_id',
        'provider.is_verified',
        'provider.address',
        'provider.company_phone',
        'provider.company_email',
        'owner.id',
        'owner.name',
        'owner.email'
      ])
      .where('provider.deleted_at IS NULL');

    if (search) {
      queryBuilder.andWhere(
        '(provider.company_name LIKE :search OR owner.name LIKE :search OR owner.email LIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (is_verified !== undefined) {
      queryBuilder.andWhere('provider.is_verified = :is_verified', { is_verified });
    }

    queryBuilder.orderBy('provider.company_name', 'ASC');

    const total = await queryBuilder.getCount();

    const skip = (validatedPage - 1) * validatedLimit;
    queryBuilder.skip(skip).take(validatedLimit);

    const providers = await queryBuilder.getMany();

    const formattedProviders = providers.map(provider => ({
      id: provider.id,
      company_name: provider.company_name,
      owner_user_id: provider.owner_user_id,
      owner_name: provider.owner?.name || 'N/A',
      owner_email: provider.owner?.email || 'N/A',
      is_verified: provider.is_verified,
      address: provider.address,
      company_phone: provider.company_phone,
      company_email: provider.company_email,
    }));

    const totalPages = Math.ceil(total / validatedLimit);
    const hasPrevious = validatedPage > 1;
    const hasNext = validatedPage < totalPages;

    return {
      data: formattedProviders,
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

  async createFromRequest(
    createProviderFromRequestDto: CreateProviderFromRequestDto,
    adminUser: User,
  ): Promise<Provider> {
    const { requestId, users, ...providerData } = createProviderFromRequestDto;

    // Verificar se a solicitação existe e está pendente
    const providerRequest = await this.providerRequestRepository.findOne({
      where: { id: requestId },
    });

    if (!providerRequest) {
      throw new NotFoundException('Solicitação de provedor não encontrada');
    }

    if (providerRequest.status !== ProviderRequestStatus.PENDING) {
      throw new ForbiddenException('Solicitação já foi processada');
    }

    // Verificar se os usuários existem
    const userIds = users.map(u => u.userId);
    const existingUsers = await this.userRepository.find({
      where: { id: In(userIds) }
    });
    
    if (existingUsers.length !== userIds.length) {
      throw new NotFoundException('Um ou mais usuários não foram encontrados');
    }

    // Criar o provedor
    const provider = this.providerRepository.create({
      company_name: providerData.companyName,
      address: providerData.address,
      latitude: providerData.latitude,
      longitude: providerData.longitude,
      description: providerData.description,
      is_verified: false,
      status: ProviderStatus.PENDING, 
      created_by: adminUser.id,
      updated_by: adminUser.id,
    });

    const savedProvider = await this.providerRepository.save(provider);

    // Associar usuários ao provedor
    for (const userAssignment of users) {
      const providerUser = this.providerUserRepository.create({
        provider_id: savedProvider.id,
        user_id: userAssignment.userId,
        providerRole: ProviderUserRole.STAFF,
        is_active: true,
        created_by: adminUser.id,
        updated_by: adminUser.id,
      });
      await this.providerUserRepository.save(providerUser);
    }

    // Atualizar status da solicitação
    await this.providerRequestRepository.update(requestId, {
      status: ProviderRequestStatus.APPROVED,
      processedBy: adminUser.id,
      processedAt: new Date(),
      notes: providerData.adminNotes,
    });

    return savedProvider;
  }

  async assignUsersToProvider(
    providerId: number,
    assignUsersDto: AssignUsersToProviderDto,
    adminUser: User,
  ): Promise<void> {
    // Verificar se o provedor existe
    const provider = await this.providerRepository.findOne({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provedor não encontrado');
    }

    // Verificar se os usuários existem
    const userIds = assignUsersDto.users.map(u => u.userId);
    const existingUsers = await this.userRepository.find({
      where: { id: In(userIds) }
    });
    
    if (existingUsers.length !== userIds.length) {
      throw new NotFoundException('Um ou mais usuários não foram encontrados');
    }

    
    const existingAssociations = await this.providerUserRepository.find({
      where: {
        provider_id: providerId,
        user_id: In(userIds),
        deleted_at: IsNull(),
      },
    });

    if (existingAssociations.length > 0) {
      const associatedUserIds = existingAssociations.map(a => a.user_id);
      throw new ForbiddenException(
        `Usuários com IDs ${associatedUserIds.join(', ')} já estão associados a este provedor`,
      );
    }

    // Impedir associação global: usuário só pode estar ativo em um único provider
    const globallyAssociated = await this.providerUserRepository.find({
      where: {
        user_id: In(userIds),
        provider_id: Not(providerId),
        is_active: true,
        deleted_at: IsNull(),
      },
    });

    if (globallyAssociated.length > 0) {
      const conflictingUserIds = globallyAssociated.map(a => a.user_id);
      throw new ForbiddenException(
        `Usuários com IDs ${conflictingUserIds.join(', ')} já estão associados a outro provedor`,
      );
    }

    // Criar associações
    for (const userAssignment of assignUsersDto.users) {
      const providerUser = this.providerUserRepository.create({
        provider_id: providerId,
        user_id: userAssignment.userId,
        providerRole: ProviderUserRole.STAFF,
        is_active: true,
        created_by: adminUser.id,
        updated_by: adminUser.id,
      });
      await this.providerUserRepository.save(providerUser);
    }
  }

  async removeUserFromProvider(
    providerId: number,
    userId: number,
    adminUser: User,
  ): Promise<void> {
    const providerUser = await this.providerUserRepository.findOne({
      where: {
        provider_id: providerId,
        user_id: userId,
        deleted_at: IsNull(),
      },
    });

    if (!providerUser) {
      throw new NotFoundException('Associação usuário-provedor não encontrada');
    }

    // Soft delete
    await this.providerUserRepository.update(providerUser.id, {
      deleted_at: new Date(),
      deleted_by: adminUser.id,
    });
  }

  async updateUserRole(
    providerId: number,
    userId: number,
    newRole: string,
    adminUser: User,
  ): Promise<void> {
    const providerUser = await this.providerUserRepository.findOne({
      where: {
        provider_id: providerId,
        user_id: userId,
        deleted_at: IsNull(),
      },
    });

    if (!providerUser) {
      throw new NotFoundException('Associação usuário-provedor não encontrada');
    }

    await this.providerUserRepository.update(providerUser.id, {
      providerRole: newRole as any,
      updated_by: adminUser.id,
      updated_at: new Date(),
    });
  }

  // Métodos específicos para endpoints com roles de provedor
  async updateProviderSettings(
    providerId: number,
    updateDto: UpdateProviderDto,
    user: User,
  ): Promise<Provider> {
    const provider = await this.providerRepository.findOne({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provedor não encontrado');
    }

    // Atualizar apenas campos permitidos para não-admins
    const allowedFields = {
      company_name: updateDto.company_name,
      description: updateDto.description,
      company_phone: updateDto.company_phone,
      address: updateDto.address,
      website: updateDto.website,
    };

    Object.assign(provider, allowedFields);
    provider.updated_by = user.id;
    provider.updated_at = new Date();

    return await this.providerRepository.save(provider);
  }

  async getProviderStaff(providerId: number, page: number = 1, limit: number = 10): Promise<any[]> {
    const staff = await this.providerUserRepository.find({
      where: {
        provider_id: providerId,
        deleted_at: IsNull(),
      },
      relations: ['user'],
      order: { created_at: 'DESC' },
    });

    return staff.map(member => ({
      id: member.id,
      userId: member.user_id,
      name: member.user?.name || 'N/A',
      email: member.user?.email || 'N/A',
      role: member.providerRole,
      is_active: member.is_active,
      joinedAt: member.created_at,
      invitedBy: member.invited_by,
      acceptedAt: member.accepted_at,
    }));
  }

  async inviteUserToProvider(
    providerId: number,
    inviteDto: { email: string; role: string },
    invitingUser: User,
  ): Promise<void> {
    // Verificar se o provedor existe
    const provider = await this.providerRepository.findOne({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provedor não encontrado');
    }

    
    const targetUser = await this.userRepository.findOne({
      where: { email: inviteDto.email },
    });

    if (!targetUser) {
      throw new NotFoundException('Usuário com este email não encontrado');
    }

    // Verificar se já existe associação
    const existingAssociation = await this.providerUserRepository.findOne({
      where: {
        provider_id: providerId,
        user_id: targetUser.id,
        deleted_at: IsNull(),
      },
    });

    if (existingAssociation) {
      throw new ForbiddenException('Usuário já está associado a este provedor');
    }

    // Criar convite/associação
    const providerUser = this.providerUserRepository.create({
      provider_id: providerId,
      user_id: targetUser.id,
      providerRole: inviteDto.role as any,
      is_active: false, // Status de convite pendente
      invited_by: invitingUser.id,
      created_by: invitingUser.id,
      updated_by: invitingUser.id,
    });

    await this.providerUserRepository.save(providerUser);
  }

  async removeStaffMember(
    providerId: number,
    userId: number,
    removingUser: User,
  ): Promise<void> {
    const providerUser = await this.providerUserRepository.findOne({
      where: {
        provider_id: providerId,
        user_id: userId,
        deleted_at: IsNull(),
      },
    });

    if (!providerUser) {
      throw new NotFoundException('Membro da equipe não encontrado');
    }

    // Não permitir que o owner se remova
    if (providerUser.providerRole === 'owner' && providerUser.user_id === removingUser.id) {
      throw new ForbiddenException('O proprietário não pode se remover do provedor');
    }

    // Soft delete
    await this.providerUserRepository.update(providerUser.id, {
      deleted_at: new Date(),
      deleted_by: removingUser.id,
    });
  }

  // Métodos para gerenciar convites
  async getUserPendingInvitations(userId: number): Promise<any[]> {
    const invitations = await this.providerUserRepository.find({
      where: {
        user_id: userId,
        is_active: false,
        deleted_at: IsNull(),
      },
      relations: ['provider'],
      order: { created_at: 'DESC' },
    });

    return invitations.map(invitation => ({
      id: invitation.id,
      providerId: invitation.provider_id,
      providerName: invitation.provider?.company_name || 'N/A',
      role: invitation.providerRole,
      invitedAt: invitation.created_at,
      invitedBy: invitation.invited_by,
    }));
  }

  async acceptProviderInvitation(
    invitationId: number,
    user: User,
  ): Promise<void> {
    const invitation = await this.providerUserRepository.findOne({
      where: {
        id: invitationId,
        user_id: user.id,
        is_active: false,
        deleted_at: IsNull(),
      },
    });

    if (!invitation) {
      throw new NotFoundException('Convite não encontrado ou já processado');
    }

    // Atualizar status para ativo
    await this.providerUserRepository.update(invitation.id, {
      is_active: true,
      accepted_at: new Date(),
      updated_by: user.id,
      updated_at: new Date(),
    });
  }

  async rejectProviderInvitation(
    invitationId: number,
    user: User,
  ): Promise<void> {
    const invitation = await this.providerUserRepository.findOne({
      where: {
        id: invitationId,
        user_id: user.id,
        is_active: false,
        deleted_at: IsNull(),
      },
    });

    if (!invitation) {
      throw new NotFoundException('Convite não encontrado ou já processado');
    }

    // Soft delete do convite
    await this.providerUserRepository.update(invitation.id, {
      deleted_at: new Date(),
      deleted_by: user.id,
    });
  }

  async getProviderInvitations(providerId: number): Promise<any[]> {
    const invitations = await this.providerUserRepository.find({
      where: {
        provider_id: providerId,
        deleted_at: IsNull(),
      },
      relations: ['user'],
      order: { created_at: 'DESC' },
    });

    return invitations.map(invitation => ({
      id: invitation.id,
      userId: invitation.user_id,
      userName: invitation.user?.name || 'N/A',
      userEmail: invitation.user?.email || 'N/A',
      role: invitation.providerRole,
      is_active: invitation.is_active,
      invitedAt: invitation.created_at,
      acceptedAt: invitation.accepted_at,
      invitedBy: invitation.invited_by,
    }));
  }

  async approveProvider(
    providerId: number,
    approveDto: ApproveProviderDto,
    adminUser: User,
  ): Promise<Provider> {
    // Verificar se o provider existe
    const provider = await this.providerRepository.findOne({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider não encontrado');
    }

    // Verificar se o usuário é admin
    if (adminUser.user_type !== UserType.ADMIN) {
      throw new ForbiddenException('Apenas administradores podem aprovar/rejeitar providers');
    }

    // Atualizar status e verificação conforme regra
    const now = new Date();
    const updateData: any = {
      status: approveDto.status === ApproveStatus.REJECTED ? ProviderStatus.REJECTED : ProviderStatus.APPROVED,
      is_verified: true,
      admin_notes: approveDto.admin_notes ?? null,
      updated_by: adminUser.id,
      updated_at: now,
      verification_date: now,
    };

    await this.providerRepository.update(providerId, updateData);

    // Buscar o provider atualizado
    const updatedProvider = await this.providerRepository.findOne({
      where: { id: providerId, deleted_at: IsNull() },
    });

    if (!updatedProvider) {
      throw new NotFoundException('Erro ao atualizar provider');
    }

    this.logger.log(
      `Provider ${providerId} ${approveDto.status} por admin ${adminUser.id}`,
    );

    return updatedProvider;
  }

  async associateUserToProvider(
    providerId: number,
    dto: AssociateUserToProviderDto,
    adminUser: User,
  ): Promise<void> {
    // Verificar se o provedor existe
    const provider = await this.providerRepository.findOne({
      where: { id: providerId, deleted_at: IsNull() },
    });
    if (!provider) {
      throw new NotFoundException('Provedor não encontrado');
    }

    // Verificar se o usuário existe e se é do tipo PROVIDER
    const user = await this.userRepository.findOne({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    if (user.user_type !== UserType.PROVIDER) {
      throw new ForbiddenException('O usuário deve ter user_type "provider" para ser associado a um provedor');
    }

    // Verificar se já existe associação ativa
    const existingAssociation = await this.providerUserRepository.findOne({
      where: {
        provider_id: providerId,
        user_id: dto.userId,
        deleted_at: IsNull(),
      },
    });
    if (existingAssociation) {
      throw new ForbiddenException('Usuário já está associado a este provedor');
    }

    // Impedir associação global: usuário só pode estar ativo em um único provider
    const globalAssociation = await this.providerUserRepository.findOne({
      where: {
        user_id: dto.userId,
        provider_id: Not(providerId),
        is_active: true,
        deleted_at: IsNull(),
      },
    });

    if (globalAssociation) {
      throw new ForbiddenException('Usuário já está associado a outro provedor');
    }

    // Criar associação
    const providerUser = this.providerUserRepository.create({
      provider_id: providerId,
      user_id: dto.userId,
      providerRole: ProviderUserRole.STAFF,
      is_active: true,
      created_by: adminUser.id,
      updated_by: adminUser.id,
    });

    await this.providerUserRepository.save(providerUser);
  }
}
