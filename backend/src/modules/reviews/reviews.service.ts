import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, Like, Between, MoreThanOrEqual, LessThanOrEqual, Not } from 'typeorm';
import { Review } from '../../entities/review.entity';
import { Produtos } from '../../entities/produto.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewSearchDto } from './dto/review-search.dto';
import { ReviewResponseDto } from './dto/review-response.dto';
import { PaginatedResponseDto, PaginationInfoDto } from '../../common/dto/pagination.dto';
import { MetricsService } from '../metrics/metrics.service';
import { MetricType } from '../../entities/metric.entity';
import { Provider } from '../../entities/provider.entity';
import { Notification, NotificationType } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { EmailService } from '../auth/email.service';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private metricsService: MetricsService,
    private emailService: EmailService,
  ) {}

  async create(createReviewDto: CreateReviewDto, req?: any): Promise<Review> {
    const review = this.reviewRepository.create(createReviewDto);
    const savedReview = await this.reviewRepository.save(review);

    // Buscar produto para pegar provider_id
    const produto = await this.produtoRepository.findOne({
      where: { id: savedReview.produto_id },
    });

    // Registrar métrica de review criado
    this.metricsService.record({
      metricType: MetricType.REVIEW_CREATED,
      entityType: 'review',
      entityId: savedReview.id,
      userId: savedReview.user_id,
      metadata: {
        produto_id: savedReview.produto_id,
        provider_id: produto?.provider_id,
        rating: savedReview.rating,
      },
      req,
    });

    // Criação de notificações e envio de emails em background
    try {
      const actor = await this.userRepository.findOne({ where: { id: savedReview.user_id } });
      const provider = produto?.provider_id ? await this.providerRepository.findOne({ where: { id: produto.provider_id }, relations: ['owner'] }) : null;
      const providerOwnerId = provider?.owner_user_id;
      const providerOwnerEmail = provider?.owner?.email;

      const toSave: Notification[] = [];
      toSave.push(this.notificationRepository.create({
        user_id: savedReview.user_id,
        title: 'Avaliação criada',
        message: `A sua avaliação para ${produto?.name || 'o produto'} foi registrada.`,
        notification_type: NotificationType.REVIEW,
        related_id: savedReview.id,
        related_type: 'review',
        created_by: savedReview.user_id,
      }));
      if (providerOwnerId) {
        toSave.push(this.notificationRepository.create({
          user_id: providerOwnerId,
          title: 'Nova avaliação',
          message: `Uma nova avaliação foi registrada para o produto ${produto?.name || 'N/D'}.`,
          notification_type: NotificationType.REVIEW,
          related_id: savedReview.id,
          related_type: 'review',
          created_by: savedReview.user_id,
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

    return savedReview;
  }

  async findAll(): Promise<Review[]> {
    return await this.reviewRepository.find({
      where: { deleted_at: IsNull() },
      relations: ['user', 'produto', 'booking'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Review> {
    const review = await this.reviewRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['user', 'produto', 'booking'],
    });

    if (!review) {
      throw new NotFoundException(`Avaliação com ID ${id} não encontrada`);
    }

    return review;
  }

  async update(id: number, updateReviewDto: UpdateReviewDto): Promise<Review> {
    const review = await this.findOne(id);
    Object.assign(review, updateReviewDto);
    return await this.reviewRepository.save(review);
  }

  async remove(id: number): Promise<void> {
    const review = await this.findOne(id);
    review.deleted_at = new Date();
    await this.reviewRepository.save(review);
  }

  async findWithFilters(query: ReviewSearchDto): Promise<PaginatedResponseDto<ReviewResponseDto>> {
    const {
      page = 1,
      limit = 10,
      provider_id,
      produto_id,
      user_id,
      min_rating,
      max_rating,
      is_verified,
      is_approved,
      moderated_by_admin,
      avaliacoes_com_pros,
      avaliacoes_com_cons,
      search_text,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = query;

    const queryBuilder = this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.user', 'user')
      .leftJoinAndSelect('review.produto', 'produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .where('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL');

    if (provider_id) {
      queryBuilder.andWhere('provider.id = :provider_id', { provider_id });
    }

    if (produto_id) {
      queryBuilder.andWhere('review.produto_id = :produto_id', { produto_id });
    }

    if (user_id) {
      queryBuilder.andWhere('review.user_id = :user_id', { user_id });
    }

    if (min_rating !== undefined) {
      queryBuilder.andWhere('review.rating >= :min_rating', { min_rating });
    }

    if (max_rating !== undefined) {
      queryBuilder.andWhere('review.rating <= :max_rating', { max_rating });
    }

    if (is_verified === 'true') {
      queryBuilder.andWhere('review.is_verified = :is_verified', { is_verified: true });
    } else if (is_verified === 'false') {
      queryBuilder.andWhere('review.is_verified = :is_verified', { is_verified: false });
    }

    if (is_approved === 'true') {
      queryBuilder.andWhere('review.is_approved = :is_approved', { is_approved: true });
    } else if (is_approved === 'false') {
      queryBuilder.andWhere('review.is_approved = :is_approved', { is_approved: false });
    }

    if (moderated_by_admin === 'true') {
      queryBuilder.andWhere('review.moderated_by_admin = :moderated_by_admin', { moderated_by_admin: true });
    } else if (moderated_by_admin === 'false') {
      queryBuilder.andWhere('review.moderated_by_admin = :moderated_by_admin', { moderated_by_admin: false });
    }

    if (avaliacoes_com_pros === 'true') {
      queryBuilder.andWhere('review.pros IS NOT NULL AND review.pros != ""');
    }

    if (avaliacoes_com_cons === 'true') {
      queryBuilder.andWhere('review.cons IS NOT NULL AND review.cons != ""');
    }

    if (search_text) {
      queryBuilder.andWhere(
        '(review.title LIKE :search_text OR review.comment LIKE :search_text OR review.pros LIKE :search_text OR review.cons LIKE :search_text)',
        { search_text: `%${search_text}%` }
      );
    }

    queryBuilder.orderBy(`review.${sort_by}`, sort_order);

    const total = await queryBuilder.getCount();

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const reviews = await queryBuilder.getMany();

    const formattedReviews = reviews.map(review => this.formatReviewResponse(review));

    const totalPages = Math.ceil(total / limit);
    const paginationInfo: PaginationInfoDto = {
      page,
      limit,
      total,
      totalPages,
      hasPrevious: page > 1,
      hasNext: page < totalPages,
    };

    return {
      data: formattedReviews,
      pagination: paginationInfo,
    };
  }

  async findReviewsByProvider(providerId: number, query: ReviewSearchDto): Promise<PaginatedResponseDto<ReviewResponseDto>> {
    const searchQuery = { ...query, provider_id: providerId };
    return this.findWithFilters(searchQuery);
  }

  async findReviewsByProduto(produtoId: number, query: ReviewSearchDto): Promise<PaginatedResponseDto<ReviewResponseDto>> {
    const searchQuery = { ...query, produto_id: produtoId };
    return this.findWithFilters(searchQuery);
  }

  async findReviewsByUser(userId: number, query: ReviewSearchDto): Promise<PaginatedResponseDto<ReviewResponseDto>> {
    const searchQuery = { ...query, user_id: userId };
    return this.findWithFilters(searchQuery);
  }

  async getReviewStats(providerId?: number): Promise<{
    total: number;
    average_rating: number;
    rating_distribution: { [key: number]: number };
    verified_reviews: number;
    approved_reviews: number;
  }> {
    const queryBuilder = this.reviewRepository
      .createQueryBuilder('review')
      .leftJoin('review.produto', 'produto')
      .leftJoin('produto.provider', 'provider')
      .where('review.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL');

    if (providerId) {
      queryBuilder.andWhere('provider.id = :providerId', { providerId });
    }

    const reviews = await queryBuilder.getMany();

    const total = reviews.length;
    const average_rating = total > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / total : 0;
    
    const rating_distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(review => {
      rating_distribution[review.rating]++;
    });

    const verified_reviews = reviews.filter(review => review.is_verified).length;
    const approved_reviews = reviews.filter(review => review.is_approved).length;

    return {
      total,
      average_rating: Math.round(average_rating * 100) / 100, // Arredondar para 2 casas decimais
      rating_distribution,
      verified_reviews,
      approved_reviews,
    };
  }

  async moderateReview(id: number): Promise<Review> {
    const review = await this.findOne(id);

    review.comment = 'Comentário removido pelo administrador por ser inadequado';
    review.moderated_by_admin = true;

    return await this.reviewRepository.save(review);
  }

  private formatReviewResponse(review: Review): ReviewResponseDto {
    return {
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      pros: review.pros,
      cons: review.cons,
      visited_date: review.visited_date,
      is_verified: review.is_verified,
      is_approved: review.is_approved,
      moderated_by_admin: review.moderated_by_admin,
      helpful_votes: review.helpful_votes,
      total_votes: review.total_votes,
      created_at: review.created_at,
      user: {
        id: review.user.id,
        name: review.user.name,
        email: review.user.email,
        avatar: review.user.avatar,
      },
      produto: {
        id: review.produto.id,
        name: review.produto.name,
        slug: review.produto.slug,
        short_description: review.produto.short_description,
      },
      provider: review.produto.provider ? {
        id: review.produto.provider.id,
        company_name: review.produto.provider.company_name,
        logo: review.produto.provider.logo,
      } : undefined,
    };
  }
}
