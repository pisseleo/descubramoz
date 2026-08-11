import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';

import { User, UserType } from '../../entities/user.entity';
import { AccountAccessRequest, RequestType, RequestStatus } from '../../entities/account-access-request.entity';
import { Provider } from '../../entities/provider.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { RequestAdminAccessDto } from './dto/request-admin-access.dto';
import { ReviewAccessRequestDto } from './dto/review-access-request.dto';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import { AccessRequestsFilterDto } from './dto/access-requests-filter.dto';
import { CreateProviderInviteDto, AcceptProviderInviteDto, ProviderInviteResponseDto } from './dto/provider-invite.dto';
import { EmailService } from './email.service';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { AccessRequestsStatsDto } from './dto/access-requests-stats.dto';
import { Notification, NotificationType } from '../../entities/notification.entity';

@Injectable()
export class AccessRequestsService {
  constructor(
    @InjectRepository(AccountAccessRequest)
    private accessRequestRepository: Repository<AccountAccessRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    private emailService: EmailService,
  ) {}

  async requestAdminAccess(
    userId: number,
    requestDto: RequestAdminAccessDto,
  ): Promise<AccountAccessRequest> {
    const existingRequest = await this.accessRequestRepository.findOne({
      where: {
        requested_by_id: userId,
        request_type: requestDto.request_type,
        status: RequestStatus.PENDING,
      },
    });

    if (existingRequest) {
      throw new ConflictException('Você já tem uma solicitação pendente para este tipo de acesso');
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    if (requestDto.request_type === RequestType.PROVIDER_ACCESS) {
      if (!requestDto.provider_id) {
        throw new BadRequestException('provider_id é obrigatório para solicitações de acesso a provider');
      }

      const provider = await this.providerRepository.findOne({
        where: { id: requestDto.provider_id },
      });

      if (!provider) {
        throw new NotFoundException('Provider não encontrado');
      }
    }

    const accessRequest = this.accessRequestRepository.create({
      request_type: requestDto.request_type,
      reason: requestDto.reason,
      requested_by_id: userId,
      provider_id: requestDto.provider_id,
      status: RequestStatus.PENDING,
    });

    const savedRequest = await this.accessRequestRepository.save(accessRequest);

    await this.notifyAdminsOfNewRequest(savedRequest);

    return savedRequest;
  }

  async getMyRequests(userId: number): Promise<AccountAccessRequest[]> {
    return this.accessRequestRepository.find({
      where: { requested_by_id: userId },
      relations: ['requested_by', 'reviewed_by', 'provider'],
      order: { created_at: 'DESC' },
    });
  }

  async getAllRequests(adminUser: User): Promise<AccountAccessRequest[]> {
    if (![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(adminUser.user_type)) {
      throw new ForbiddenException('Acesso negado');
    }

    return this.accessRequestRepository.find({
      relations: ['requested_by', 'reviewed_by', 'provider'],
      order: { created_at: 'DESC' },
    });
  }

  async getFilteredRequests(
    adminUser: User,
    filterDto: AccessRequestsFilterDto,
  ): Promise<PaginatedResponseDto<AccountAccessRequest>> {
    if (![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(adminUser.user_type)) {
      throw new ForbiddenException('Acesso negado');
    }

    const { page = 1, limit = 10, request_type, status, requested_by_id, provider_id, search } = filterDto;

    const queryBuilder = this.accessRequestRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.requested_by', 'requested_by')
      .leftJoinAndSelect('request.reviewed_by', 'reviewed_by')
      .leftJoinAndSelect('request.provider', 'provider')
      .where('request.deleted_at IS NULL');

    if (request_type) {
      queryBuilder.andWhere('request.request_type = :request_type', { request_type });
    }

    if (status) {
      queryBuilder.andWhere('request.status = :status', { status });
    }

    if (requested_by_id) {
      queryBuilder.andWhere('request.requested_by_id = :requested_by_id', { requested_by_id });
    }

    if (provider_id) {
      queryBuilder.andWhere('request.provider_id = :provider_id', { provider_id });
    }

    if (search) {
      queryBuilder.andWhere(
        '(requested_by.name LIKE :search OR requested_by.email LIKE :search)',
        { search: `%${search}%` }
      );
    }

    queryBuilder.orderBy('request.created_at', 'DESC');

    const total = await queryBuilder.getCount();

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const data = await queryBuilder.getMany();

    const totalPages = Math.ceil(total / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      data,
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

  async getRequestsStats(adminUser: User): Promise<AccessRequestsStatsDto> {
    if (![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(adminUser.user_type)) {
      throw new ForbiddenException('Acesso negado');
    }

    const [total, pending, approved, rejected, cancelled] = await Promise.all([
      this.accessRequestRepository.count(),
      this.accessRequestRepository.count({ where: { status: RequestStatus.PENDING } }),
      this.accessRequestRepository.count({ where: { status: RequestStatus.APPROVED } }),
      this.accessRequestRepository.count({ where: { status: RequestStatus.REJECTED } }),
      this.accessRequestRepository.count({ where: { status: RequestStatus.CANCELLED } }),
    ]);

    return { total, pending, approved, rejected, cancelled };
  }

  async getRequestById(requestId: number, user: User): Promise<AccountAccessRequest> {
    const request = await this.accessRequestRepository.findOne({
      where: { id: requestId },
      relations: ['requested_by', 'reviewed_by', 'provider'],
    });

    if (!request) {
      throw new NotFoundException('Solicitação não encontrada');
    }

    // Verificar se o usuário tem permissão para ver esta solicitação
    if (
      request.requested_by_id !== user.id &&
      ![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(user.user_type)
    ) {
      throw new ForbiddenException('Acesso negado');
    }

    return request;
  }

  async reviewRequest(
    requestId: number,
    adminUser: User,
    reviewDto: ReviewAccessRequestDto,
  ): Promise<AccountAccessRequest> {
    // Apenas admins podem revisar solicitações
    if (![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(adminUser.user_type)) {
      throw new ForbiddenException('Apenas administradores podem revisar solicitações');
    }

    const request = await this.accessRequestRepository.findOne({
      where: { id: requestId },
      relations: ['requested_by', 'provider'],
    });

    if (!request) {
      throw new NotFoundException('Solicitação não encontrada');
    }

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Esta solicitação já foi revisada');
    }

    // Validar rejection_reason se status for REJECTED
    if (reviewDto.status === RequestStatus.REJECTED && !reviewDto.rejection_reason) {
      throw new BadRequestException('Motivo da rejeição é obrigatório');
    }

    // Atualizar a solicitação
    request.status = reviewDto.status;
    request.admin_notes = reviewDto.admin_notes || null;
    request.rejection_reason = reviewDto.rejection_reason || null;
    request.reviewed_by_id = adminUser.id;
    request.reviewed_at = new Date();

    const updatedRequest = await this.accessRequestRepository.save(request);

    // Se for uma solicitação de provider_access, atualizar o provider
    if (request.request_type === RequestType.PROVIDER_ACCESS && request.provider_id) {
      await this.updateProviderVerificationStatus(
        request.provider_id,
        reviewDto.status === RequestStatus.APPROVED,
        adminUser.id,
      );
    }

    // Enviar email de notificação para o solicitante
    await this.notifyUserOfRequestReview(updatedRequest);

    return updatedRequest;
  }

  private async updateProviderVerificationStatus(
    providerId: number,
    isVerified: boolean,
    adminUserId: number,
  ): Promise<void> {
    if (isVerified) {
      await this.providerRepository.update(providerId, {
        is_verified: true,
        verification_date: new Date(),
        updated_by: adminUserId,
        updated_at: new Date(),
      });
    } else {
      await this.providerRepository.update(providerId, {
        is_verified: false,
        updated_by: adminUserId,
        updated_at: new Date(),
      });
    }
  }

  async createAdminUser(
    adminUser: User,
    createAdminDto: CreateAdminUserDto,
  ): Promise<Partial<User>> {
    // Apenas super admins podem criar outros admins
    if (adminUser.user_type !== UserType.ADMIN) {
      throw new ForbiddenException('Apenas super administradores podem criar contas administrativas');
    }

    // Verificar se o email já existe
    const existingUser = await this.userRepository.findOne({
      where: { email: createAdminDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email já existe');
    }

    // Se foi fornecido um access_request_id, verificar se está aprovado
    if (createAdminDto.access_request_id) {
      const accessRequest = await this.accessRequestRepository.findOne({
        where: { id: createAdminDto.access_request_id },
      });

      if (!accessRequest) {
        throw new NotFoundException('Solicitação de acesso não encontrada');
      }

      if (accessRequest.status !== RequestStatus.APPROVED) {
        throw new BadRequestException('A solicitação de acesso deve estar aprovada');
      }
    }

    // Hash da senha
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(createAdminDto.password, saltRounds);

    // Criar o usuário administrativo
    const newAdminUser = this.userRepository.create({
      name: createAdminDto.name,
      last_name: createAdminDto.last_name,
      email: createAdminDto.email,
      password: hashedPassword,
      user_type: createAdminDto.user_type,
      role_id: createAdminDto.role_id || null,
      phone: createAdminDto.phone || null,
      avatar: createAdminDto.avatar || null,
      nationality: createAdminDto.nationality || null,
      document_id: createAdminDto.document_id || null,
      document_type: createAdminDto.document_type || null,
      country_id: createAdminDto.country_id || null,
      province_id: createAdminDto.province_id || null,
      district_id: createAdminDto.district_id || null,
      nuit: createAdminDto.nuit || null,
      type: createAdminDto.type || null,
      is_active: true,
      email_verified: true, // Admins são automaticamente verificados
      created_by: adminUser.id,
      updated_by: adminUser.id,
    } as any);

    const savedAdminUser = await this.userRepository.save(newAdminUser) as any;

    // Enviar email de boas-vindas
    // await this.emailService.sendAdminWelcomeEmail(savedAdminUser.email, savedAdminUser.name);

    return this.sanitizeUser(savedAdminUser);
  }

  async getAdminUsers(adminUser: User): Promise<any[]> {
    // Apenas admins podem ver a lista de usuários administrativos
    if (adminUser.user_type !== UserType.ADMIN) {
      throw new ForbiddenException('Apenas administradores podem acessar esta informação');
    }

    const adminUsers = await this.userRepository.find({
      where: { 
        user_type: UserType.ADMIN,
        is_active: true 
      },
      relations: ['role', 'country', 'province', 'district'],
    });

    // Buscar permissões separadamente para cada usuário
    const result: any[] = [];
    for (const user of adminUsers) {
      let permissions: any[] = [];
      
      if (user.role_id) {
        const rolePermissions = await this.rolePermissionRepository.find({
          where: { role_id: user.role_id },
          relations: ['permission'],
        });

        permissions = rolePermissions.map(rp => ({
          id: rp.permission.id,
          name: rp.permission.name,
          description: rp.permission.description,
          role_id: user.role_id
        }));
      }

      result.push({
        id: user.id,
        name: user.name,
        last_name: user.last_name,
        email: user.email,
        user_type: user.user_type,
        phone: user.phone,
        avatar: user.avatar,
        preferred_language: user.preferred_language,
        nationality: user.nationality,
        document_id: user.document_id,
        document_type: user.document_type,
        nuit: user.nuit,
        type: user.type,
        tourist_interests: user.tourist_interests,
        terms_accepted: user.terms_accepted,
        is_active: user.is_active,
        email_verified: user.email_verified,
        last_login: user.last_login,
        created_at: user.created_at,
        updated_at: user.updated_at,
        role_id: user.role_id,
        // Relacionamentos
        role: user.role ? {
          id: user.role.id,
          type: user.role.type,
          designation: user.role.designation
        } : null,
        country: user.country ? {
          id: user.country.id,
          name: user.country.name,
          code: user.country.code
        } : null,
        province: user.province ? {
          id: user.province.id,
          name: user.province.name
        } : null,
        district: user.district ? {
          id: user.district.id,
          name: user.district.name
        } : null,
        permissions
      });
    }

    return result;
  }

  async cancelRequest(requestId: number, userId: number): Promise<void> {
    const request = await this.accessRequestRepository.findOne({
      where: { id: requestId, requested_by_id: userId },
    });

    if (!request) {
      throw new NotFoundException('Solicitação não encontrada');
    }

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException('Apenas solicitações pendentes podem ser canceladas');
    }

    request.status = RequestStatus.CANCELLED;
    await this.accessRequestRepository.save(request);
  }

  private async notifyAdminsOfNewRequest(request: AccountAccessRequest): Promise<void> {
    const admins = await this.userRepository.find({
      where: { user_type: UserType.ADMIN, is_active: true },
    });

    const notifications = admins.map(admin => this.notificationRepository.create({
      user_id: admin.id,
      title: 'Nova solicitação de acesso',
      message: `Uma nova solicitação de acesso do tipo ${request.request_type} foi criada.`,
      notification_type: NotificationType.SYSTEM,
      related_id: request.id,
      related_type: 'account_access_request',
    }));

    await this.notificationRepository.save(notifications);

    for (const admin of admins) {
      setTimeout(() => {
        this.emailService
          .sendNewAccessRequestNotification(admin.email, admin.name, request)
          .catch(() => { /* swallow errors to avoid crashing the app */ });
      }, 0);
    }
  }

  private async notifyUserOfRequestReview(request: AccountAccessRequest): Promise<void> {
    const notification = this.notificationRepository.create({
      user_id: request.requested_by_id,
      title: 'Atualização da solicitação de acesso',
      message: `Sua solicitação de acesso foi ${request.status.toLowerCase()}.`,
      notification_type: NotificationType.SYSTEM,
      related_id: request.id,
      related_type: 'account_access_request',
    });

    await this.notificationRepository.save(notification);

    setTimeout(() => {
      this.emailService
        .sendAccessRequestReviewNotification(
          request.requested_by.email,
          request.requested_by.name,
          request,
        )
        .catch(() => { /* swallow errors to avoid crashing the app */ });
    }, 0);
  }

  private sanitizeUser(user: User): Partial<User> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, refresh_token, reset_password_token, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  // ===== MÉTODOS PARA GERENCIAR CONVITES DE PROVIDER =====

  async createProviderInvite(
    adminUser: User,
    inviteDto: CreateProviderInviteDto,
  ): Promise<ProviderInviteResponseDto> {
    // Verificar se o usuário tem permissão para convidar para este provider
    const providerUser = await this.providerUserRepository.findOne({
      where: { 
        user_id: adminUser.id,
        provider_id: inviteDto.provider_id,
        is_active: true 
      },
      relations: ['role'],
    });

    if (!providerUser) {
      throw new ForbiddenException('Você não tem permissão para convidar usuários para este provider');
    }

    // Verificar se o provider existe
    const provider = await this.providerRepository.findOne({
      where: { id: inviteDto.provider_id },
    });

    if (!provider) {
      throw new NotFoundException('Provider não encontrado');
    }

    // Verificar se já existe um convite pendente para este email neste provider
    const existingInvite = await this.providerUserRepository.findOne({
      where: { 
        provider_id: inviteDto.provider_id,
        user: { email: inviteDto.email },
        is_active: false, // Convites pendentes
      },
      relations: ['user'],
    });

    if (existingInvite) {
      throw new ConflictException('Já existe um convite pendente para este email neste provider');
    }

    // Verificar se o usuário já é membro ativo deste provider
    const existingMember = await this.providerUserRepository.findOne({
      where: { 
        provider_id: inviteDto.provider_id,
        user: { email: inviteDto.email },
        is_active: true,
      },
      relations: ['user'],
    });

    if (existingMember) {
      throw new ConflictException('Este usuário já é membro ativo deste provider');
    }

    // Buscar ou criar usuário
    let user = await this.userRepository.findOne({
      where: { email: inviteDto.email },
    });

    if (!user) {
      // Criar novo usuário
      user = this.userRepository.create({
        name: inviteDto.name,
        email: inviteDto.email,
        user_type: UserType.PROVIDER,
        is_active: true,
        email_verified: false,
      });
      user = await this.userRepository.save(user);
    }

    // Gerar token de convite
    const inviteToken = this.generateInviteToken();

    // Criar provider_user como convite (não ativo)
    const providerInvite = this.providerUserRepository.create({
      provider_id: inviteDto.provider_id,
      user_id: user.id,
      role_id: inviteDto.role_id,
      is_active: false, // Não ativo até ser aceito
      invited_by: adminUser.id,
      invited_at: new Date(),
      accepted_at: undefined, // Use undefined instead of null
    });

    const savedInvite = await this.providerUserRepository.save(providerInvite);

    // Enviar email de convite
    await this.emailService.sendProviderInviteEmail(
      inviteDto.email,
      inviteDto.name,
      provider.company_name,
      inviteToken,
      inviteDto.message,
    );

    return this.formatProviderInviteResponse(savedInvite, provider, inviteToken);
  }

  async getProviderInvites(adminUser: User, providerId?: number): Promise<ProviderInviteResponseDto[]> {
    let queryBuilder = this.providerUserRepository
      .createQueryBuilder('providerUser')
      .leftJoinAndSelect('providerUser.user', 'user')
      .leftJoinAndSelect('providerUser.provider', 'provider')
      .leftJoinAndSelect('providerUser.role', 'role')
      .where('providerUser.is_active = :isActive', { isActive: false }) // Apenas convites pendentes
      .andWhere('providerUser.accepted_at IS NULL');

    // Se providerId for fornecido, filtrar por provider
    if (providerId) {
      queryBuilder = queryBuilder.andWhere('providerUser.provider_id = :providerId', { providerId });
    }

    const invites = await queryBuilder.getMany();

    return invites.map(invite => this.formatProviderInviteResponse(invite, invite.provider));
  }

  async acceptProviderInvite(inviteDto: AcceptProviderInviteDto): Promise<ProviderInviteResponseDto> {
    // Buscar o convite pelo token (implementação simplificada)
    const providerUser = await this.providerUserRepository.findOne({
      where: { 
        is_active: false,
        accepted_at: undefined, // Use undefined instead of null
      },
      relations: ['user', 'provider', 'role'],
    });

    if (!providerUser) {
      throw new NotFoundException('Convite não encontrado ou já expirado');
    }

    // Ativar o convite
    providerUser.is_active = true;
    providerUser.accepted_at = new Date();
    
    const acceptedInvite = await this.providerUserRepository.save(providerUser);

    // Se for um novo usuário e senha foi fornecida, definir a senha
    if (inviteDto.password && !providerUser.user.password) {
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(inviteDto.password, saltRounds);
      
      await this.userRepository.update(providerUser.user_id, {
        password: hashedPassword,
        email_verified: true,
      });
    }

    return this.formatProviderInviteResponse(acceptedInvite, acceptedInvite.provider);
  }

  async cancelProviderInvite(inviteId: number, adminUser: User): Promise<void> {
    const invite = await this.providerUserRepository.findOne({
      where: { 
        id: inviteId,
        is_active: false,
        accepted_at: undefined, // Use undefined instead of null
      },
      relations: ['provider'],
    });

    if (!invite) {
      throw new NotFoundException('Convite não encontrado');
    }

    // Verificar se o usuário tem permissão para cancelar este convite
    const hasPermission = await this.providerUserRepository.findOne({
      where: { 
        user_id: adminUser.id,
        provider_id: invite.provider_id,
        is_active: true,
      },
    });

    if (!hasPermission) {
      throw new ForbiddenException('Você não tem permissão para cancelar este convite');
    }

    // Deletar o convite
    await this.providerUserRepository.remove(invite);
  }

  private generateInviteToken(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  private formatProviderInviteResponse(
    providerUser: ProviderUser,
    provider: Provider,
    inviteToken?: string,
  ): ProviderInviteResponseDto {
    return {
      id: providerUser.id,
      email: providerUser.user.email,
      name: providerUser.user.name,
      provider_id: providerUser.provider_id,
      provider_name: provider.company_name,
      role_id: providerUser.role_id,
      role_name: providerUser.role?.type || 'Unknown',
      is_accepted: providerUser.is_active && providerUser.accepted_at !== null,
      invited_at: providerUser.invited_at,
      accepted_at: providerUser.accepted_at,
      invite_token: inviteToken || 'token-not-available',
    };
  }

  async updateAdminUser(
    id: number,
    adminUser: User,
    updateAdminDto: UpdateAdminUserDto,
  ): Promise<Partial<User>> {
    // Verificar se o usuário que está fazendo a edição é admin
    if (adminUser.user_type !== UserType.ADMIN) {
      throw new ForbiddenException('Apenas administradores podem editar usuários administrativos');
    }

    // Buscar o usuário a ser editado
    const userToUpdate = await this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });

    if (!userToUpdate) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verificar se o usuário a ser editado é do tipo admin ou content_manager
    if (![UserType.ADMIN, UserType.CONTENT_MANAGER].includes(userToUpdate.user_type)) {
      throw new BadRequestException('Este usuário não é um usuário administrativo');
    }

    // Verificar se o email já está sendo usado por outro usuário
    if (updateAdminDto.email && updateAdminDto.email !== userToUpdate.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateAdminDto.email },
      });

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Este email já está sendo usado por outro usuário');
      }
    }

    // Atualizar os campos fornecidos
    Object.keys(updateAdminDto).forEach(key => {
      if (updateAdminDto[key] !== undefined) {
        userToUpdate[key] = updateAdminDto[key];
      }
    });

    userToUpdate.updated_at = new Date();

    // Salvar as alterações
    const updatedUser = await this.userRepository.save(userToUpdate);

    // Retornar dados sanitizados
    return this.sanitizeUser(updatedUser);
  }
}
