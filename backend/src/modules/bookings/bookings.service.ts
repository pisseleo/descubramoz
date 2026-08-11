import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, Between } from 'typeorm';
import {
  Booking,
  BookingStatus,
  PaymentStatus,
} from '../../entities/booking.entity';
import { Produtos } from '../../entities/produto.entity';
import { User, UserType } from '../../entities/user.entity';
import { DateUtil } from '../../common/utils/date.util';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { BookingFilterDto } from './dto/booking-filter.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { ConfirmBookingDto } from './dto/confirm-booking.dto';
import { UserResponseDto } from '../../common/dto/user-response.dto';
import { MetricsService } from '../metrics/metrics.service';
import { MetricType } from '../../entities/metric.entity';
import { BookingReportQueryDto, BookingReportRowDto } from './dto/booking-report.dto';
import { RevenueReportQueryDto, RevenueReportRowDto } from './dto/revenue-report.dto';

type CancellationPolicy = {
  fee_percentage?: number;
  free_cancellation_hours?: number;
  progressive_fees?: Array<{ hours_before: number; fee_percentage: number }>;
  default_fee_percentage?: number;
};

import { Provider } from '../../entities/provider.entity';
import { Notification, NotificationType } from '../../entities/notification.entity';
import { EmailService } from '../auth/email.service';
import { ProviderUser } from '../../entities/provider-user.entity';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    private metricsService: MetricsService,
    private emailService: EmailService,
  ) {}

  async create(
    createBookingDto: CreateBookingDto,
    userId: number,
    req?: any,
  ): Promise<any> {
    // Verify produto exists and is available
    const produto = await this.produtoRepository.findOne({
      where: {
        id: createBookingDto.produto_id,
        is_available: true,
        is_approved: true,
      },
      relations: ['provider'],
    });

    if (!produto) {
      throw new NotFoundException('Product not found or not available');
    }

    // Generate unique booking code
    const bookingCode = await this.generateBookingCode();

    // Definir preço total padrão para produtos sem preço
    const totalPrice =
      typeof createBookingDto.total_price === 'number'
        ? createBookingDto.total_price
        : 0;

    // Calculate cancellation fee based on policy
    const cancellationFee = this.calculateCancellationFee(
      (produto.cancellation_policy ?? undefined) as unknown as CancellationPolicy,
      totalPrice,
    );

    const booking = this.bookingRepository.create({
      produto_id: createBookingDto.produto_id,
      booking_date: DateUtil.toDatabase(createBookingDto.booking_date),
      start_date: createBookingDto.start_date ? DateUtil.toDatabase(createBookingDto.start_date) : undefined,
      end_date: createBookingDto.end_date ? DateUtil.toDatabase(createBookingDto.end_date) : undefined,
      start_time: createBookingDto.start_time,
      end_time: createBookingDto.end_time,
      number_of_people: createBookingDto.number_of_people,
      adults_count: createBookingDto.adults_count,
      children_count: createBookingDto.children_count,
      extras: createBookingDto.extras,
      special_requests: createBookingDto.special_requests,
      total_price: totalPrice,
      currency: createBookingDto.currency,
      requires_payment: !!createBookingDto.requires_payment,
      user_id: userId,
      booking_code: bookingCode,
      cancellation_fee: cancellationFee, // CORREÇÃO 1: usar camelCase
      status: BookingStatus.PENDING,
      payment_status: createBookingDto.requires_payment
        ? PaymentStatus.PENDING
        : PaymentStatus.NOT_REQUIRED,
      cancellation_policy_snapshot: (produto.cancellation_policy ?? undefined) as unknown as CancellationPolicy,
      created_by: userId,
    });

    const savedBooking = await this.bookingRepository.save(booking);

    // Registrar métrica de booking criado
    this.metricsService.record({
      metricType: MetricType.BOOKING_CREATED,
      entityType: 'booking',
      entityId: savedBooking.id,
      userId,
      metadata: {
        produto_id: savedBooking.produto_id,
        provider_id: produto.provider_id,
        value: savedBooking.total_price,
        currency: savedBooking.currency,
        number_of_people: savedBooking.number_of_people,
        booking_date: savedBooking.booking_date,
      },
      req,
    });

    // Criação de notificações e envio de emails em background
    try {
      const actor = await this.userRepository.findOne({ where: { id: userId } });
      const provider = await this.providerRepository.findOne({ where: { id: produto.provider_id }, relations: ['owner'] });
      const providerOwnerId = provider?.owner_user_id;
      const providerOwnerEmail = provider?.owner?.email;

      const toSave: Notification[] = [];
      toSave.push(this.notificationRepository.create({
        user_id: userId,
        title: 'Reserva criada',
        message: `A sua reserva ${savedBooking.booking_code} para ${produto.name} foi criada com sucesso.`,
        notification_type: NotificationType.BOOKING,
        related_id: savedBooking.id,
        related_type: 'booking',
        created_by: userId,
      }));
      if (providerOwnerId) {
        toSave.push(this.notificationRepository.create({
          user_id: providerOwnerId,
          title: 'Nova reserva',
          message: `Foi criada uma nova reserva (${savedBooking.booking_code}) para o produto ${produto.name}.`,
          notification_type: NotificationType.BOOKING,
          related_id: savedBooking.id,
          related_type: 'booking',
          created_by: userId,
        }));
      }
      await this.notificationRepository.save(toSave);

      // Enviar emails sem bloquear o fluxo
      if (actor?.email) {
        setTimeout(() => {
          this.emailService
            .sendBookingCreatedEmail(actor.email, savedBooking, produto, provider)
            .catch(err => console.error('Falha ao enviar email de reserva para usuário:', err));
        }, 0);
      }
      if (providerOwnerEmail) {
        setTimeout(() => {
          this.emailService
            .sendBookingCreatedEmail(providerOwnerEmail, savedBooking, produto, provider)
            .catch(err => console.error('Falha ao enviar email de reserva para provider:', err));
        }, 0);
      }
    } catch (e) {
      console.error('Erro ao criar notificações de reserva:', e);
    }


    return {
      id: savedBooking.id,
      booking_code: savedBooking.booking_code,
      status: savedBooking.status,
      payment_status: savedBooking.payment_status,
      booking_date: savedBooking.booking_date,
      start_date: savedBooking.start_date,
      end_date: savedBooking.end_date,
      start_time: savedBooking.start_time,
      end_time: savedBooking.end_time,
      number_of_people: savedBooking.number_of_people,
      adults_count: savedBooking.adults_count,
      children_count: savedBooking.children_count,
      total_price: savedBooking.total_price,
      currency: savedBooking.currency,
      cancellation_fee: savedBooking.cancellation_fee,
      special_requests: savedBooking.special_requests,
      extras: savedBooking.extras,
      created_at: savedBooking.created_at,
      produto: {
        id: produto.id,
        name: produto.name,
        description: produto.description,
        average_price: produto.average_price,
        provider: produto.provider ? {
          id: produto.provider.id,
          company_name: produto.provider.company_name,
          phone: produto.provider.company_phone,
          email: produto.provider.company_email,
        } : null,
      },
      message: 'Reserva criada com sucesso',
    };
  }

  async findAll(filterDto?: BookingFilterDto): Promise<{
    bookings: Booking[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = filterDto?.page || 1;
    const limit = filterDto?.limit || 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.produto', 'produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .where('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL');

    // Apply filters
    if (filterDto?.status) {
      queryBuilder.andWhere('booking.status IN (:...status)', {
        status: Array.isArray(filterDto.status)
          ? filterDto.status
          : [filterDto.status],
      });
    }

    if (filterDto?.user_id) {
      queryBuilder.andWhere('booking.user_id = :userId', {
        userId: filterDto.user_id,
      });
    }

    if (filterDto?.produto_id) {
      queryBuilder.andWhere('booking.produto_id = :produtoId', {
        produtoId: filterDto.produto_id,
      });
    }

    if (filterDto?.date_from && filterDto?.date_to) {
      queryBuilder.andWhere(
        'booking.booking_date BETWEEN :dateFrom AND :dateTo',
        {
          dateFrom: filterDto.date_from,
          dateTo: filterDto.date_to,
        },
      );
    }

    if (filterDto?.payment_status) {
      queryBuilder.andWhere('booking.payment_status = :paymentStatus', {
        paymentStatus: filterDto.payment_status,
      });
    }

    const [bookings, total] = await queryBuilder
      .orderBy('booking.created_at', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    // Transform bookings to remove sensitive user data
    const transformedBookings = bookings.map(booking => this.transformBookingData(booking));

    return {
      bookings: transformedBookings,
      total,
      page,
      totalPages,
    };
  }

  async findOne(id: number): Promise<Booking> {
    const booking = await this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.produto', 'produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.media', 'media')
      .leftJoinAndSelect('booking.payments', 'payments')
      .leftJoinAndSelect('booking.reviews', 'reviews')
      .where('booking.id = :id', { id })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .getOne();

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    // Transform booking to remove sensitive user data
    return this.transformBookingData(booking);
  }

  async findUserBookings(
    userId: number,
    filterDto?: BookingFilterDto,
  ): Promise<{
    bookings: Booking[];
    total: number;
    page: number;
    totalPages: number;
  }> {    
    const page = filterDto?.page || 1;
    const limit = filterDto?.limit || 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.produto', 'produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .where('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .andWhere('booking.user_id = :userId', { userId });

    // Apply additional filters
    if (filterDto?.status) {
      queryBuilder.andWhere('booking.status IN (:...status)', {
        status: Array.isArray(filterDto.status)
          ? filterDto.status
          : [filterDto.status],
      });
    }

    if (filterDto?.produto_id) {
      queryBuilder.andWhere('booking.produto_id = :produtoId', {
        produtoId: filterDto.produto_id,
      });
    }

    if (filterDto?.date_from && filterDto?.date_to) {
      queryBuilder.andWhere(
        'booking.booking_date BETWEEN :dateFrom AND :dateTo',
        {
          dateFrom: filterDto.date_from,
          dateTo: filterDto.date_to,
        },
      );
    }

    if (filterDto?.payment_status) {
      queryBuilder.andWhere('booking.payment_status = :paymentStatus', {
        paymentStatus: filterDto.payment_status,
      });
    }

    const [bookings, total] = await queryBuilder
      .orderBy('booking.created_at', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    // Transform bookings to remove sensitive user data
    const transformedBookings = bookings.map(booking => this.transformBookingData(booking));

    return {
      bookings: transformedBookings,
      total,
      page,
      totalPages,
    };
  }

  async getBookingsReport(query: BookingReportQueryDto): Promise<BookingReportRowDto[]> {
    let start: Date;
    let end: Date;

    try {
      start = query.start_date
        ? DateUtil.fromFrontendDate(query.start_date)
        : DateUtil.now().subtract(30, 'days').startOf('day').toDate();
      end = query.end_date
        ? DateUtil.fromFrontendDate(query.end_date)
        : DateUtil.now().endOf('day').toDate();
    } catch (e) {
      throw new BadRequestException('Formato de data inválido. Use YYYY-MM-DD ou ISO 8601');
    }

    if (start.getTime() > end.getTime()) {
      throw new BadRequestException('start_date não pode ser maior que end_date');
    }

    const startDate = DateUtil.formatToDateString(start);
    const endDate = DateUtil.formatToDateString(end);
    const limit = query.limit ?? 100;

    const produtoName = query.produto_name?.trim();
    const providerName = query.provider_name?.trim();

    const whereParts: string[] = ['b.deleted_at IS NULL', 'p.deleted_at IS NULL', 'b.booking_date BETWEEN ? AND ?'];
    const params: Array<string | number> = [startDate, endDate];

    if (query.search) {
      const search = query.search.trim();
      const isNumeric = !isNaN(Number(search));
      const searchConditions: string[] = [];

      if (isNumeric) {
        searchConditions.push('p.id = ?');
        params.push(search);
        searchConditions.push('pr.id = ?');
        params.push(search);
      }

      searchConditions.push('p.name LIKE ?');
      params.push(`%${search}%`);
      searchConditions.push('pr.company_name LIKE ?');
      params.push(`%${search}%`);

      whereParts.push(`(${searchConditions.join(' OR ')})`);
    }

    if (query.produto_id) {
      whereParts.push('p.id = ?');
      params.push(query.produto_id);
    }
    if (produtoName) {
      whereParts.push('p.name LIKE ?');
      params.push(`%${produtoName}%`);
    }
    if (query.provider_id) {
      whereParts.push('pr.id = ?');
      params.push(query.provider_id);
    }
    if (providerName) {
      whereParts.push('pr.company_name LIKE ?');
      params.push(`%${providerName}%`);
    }
    if (query.payment_status) {
      whereParts.push('b.payment_status = ?');
      params.push(query.payment_status);
    }
    if (query.status) {
      whereParts.push('b.status = ?');
      params.push(query.status);
    }

    const rows = await this.bookingRepository.query(
      `SELECT
         b.id AS booking_id,
         b.booking_code AS booking_code,
         b.status AS status,
         b.payment_status AS payment_status,
         b.start_date AS start_date,
         b.end_date AS end_date,
         p.id AS produto_id,
         p.name AS produto_name,
         pr.id AS provider_id,
         pr.company_name AS provider_name,
         pr.owner_user_id AS provider_user_id,
         owner.name AS provider_user_name,
         COALESCE(prod_stats.total_product_bookings, 0) AS total_product_bookings,
         COALESCE(prod_stats.total_product_cancelled_bookings, 0) AS total_product_cancelled_bookings,
         b.cancellation_reason AS cancellation_reason,
         COALESCE(pay_stats.transacted_value, 0) AS transacted_value
       FROM bookings b
       INNER JOIN products p ON p.id = b.produto_id
       INNER JOIN providers pr ON pr.id = p.provider_id
       LEFT JOIN users owner ON owner.id = pr.owner_user_id
       LEFT JOIN (
         SELECT
           b2.produto_id AS produto_id,
           COUNT(*) AS total_product_bookings,
           SUM(CASE WHEN b2.status = 'cancelled' THEN 1 ELSE 0 END) AS total_product_cancelled_bookings
         FROM bookings b2
         WHERE b2.deleted_at IS NULL
           AND b2.booking_date BETWEEN ? AND ?
         GROUP BY b2.produto_id
       ) prod_stats ON prod_stats.produto_id = b.produto_id
       LEFT JOIN (
         SELECT
           pay.booking_id AS booking_id,
           SUM(pay.total) AS transacted_value
         FROM payments pay
         WHERE pay.deleted_at IS NULL
           AND pay.status = 'completed'
         GROUP BY pay.booking_id
       ) pay_stats ON pay_stats.booking_id = b.id
       WHERE ${whereParts.join(' AND ')}
       ORDER BY b.created_at DESC
       LIMIT ?`,
      [startDate, endDate, ...params, limit],
    );

    return rows.map((r) => ({
      booking_id: parseInt(r.booking_id, 10) || 0,
      booking_code: r.booking_code,
      status: r.status,
      payment_status: r.payment_status,
      start_date: r.start_date ?? null,
      end_date: r.end_date ?? null,
      produto_id: parseInt(r.produto_id, 10) || 0,
      produto_name: r.produto_name,
      provider_id: parseInt(r.provider_id, 10) || 0,
      provider_name: r.provider_name,
      provider_user_id: r.provider_user_id != null ? parseInt(r.provider_user_id, 10) : null,
      provider_user_name: r.provider_user_name ?? null,
      total_product_bookings: parseInt(r.total_product_bookings, 10) || 0,
      total_product_cancelled_bookings: parseInt(r.total_product_cancelled_bookings, 10) || 0,
      cancellation_reason: r.cancellation_reason ?? null,
      transacted_value: typeof r.transacted_value === 'number' ? r.transacted_value : parseFloat(r.transacted_value || '0'),
    }));
  }

  async getRevenueReport(query: RevenueReportQueryDto): Promise<RevenueReportRowDto[]> {
    const params: any[] = [];
    const whereParts: string[] = ['p.deleted_at IS NULL']; // Providers must exist

    if (query.start_date) {
      try {
        const startDate = DateUtil.formatToDateString(DateUtil.fromFrontendDate(query.start_date));
        whereParts.push('b.booking_date >= ?');
        params.push(startDate);
      } catch (e) {
        throw new BadRequestException('Invalid start_date');
      }
    }

    if (query.end_date) {
      try {
        const endDate = DateUtil.formatToDateString(DateUtil.fromFrontendDate(query.end_date));
        whereParts.push('b.booking_date <= ?');
        params.push(endDate);
      } catch (e) {
        throw new BadRequestException('Invalid end_date');
      }
    }

    // Filter by specific provider if requested
    if (query.provider_id) {
      whereParts.push('p.id = ?');
      params.push(query.provider_id);
    }

    if (query.provider_name) {
      whereParts.push('p.company_name LIKE ?');
      params.push(`%${query.provider_name}%`);
    }

    // Hard constraint: Revenue is only realized for past bookings
    // booking_date < TODAY
    const today = DateUtil.formatToDateString(DateUtil.nowAsDate());
    whereParts.push('b.booking_date < ?');
    params.push(today);

    // Hard constraint: Not cancelled
    whereParts.push("b.status != 'cancelled'");
    whereParts.push('b.deleted_at IS NULL');

    const limit = query.limit ?? 100;

    const rows = await this.bookingRepository.query(
      `SELECT
         p.id AS provider_id,
         p.company_name AS provider_name,
         p.owner_user_id AS provider_user_id,
         u.name AS provider_user_name,
         COALESCE(SUM(b.total_price), 0) AS accumulated_revenue,
         COUNT(b.id) AS total_bookings
       FROM providers p
       INNER JOIN products prod ON prod.provider_id = p.id
       INNER JOIN bookings b ON b.produto_id = prod.id
       LEFT JOIN users u ON u.id = p.owner_user_id
       WHERE ${whereParts.join(' AND ')}
       GROUP BY p.id
       LIMIT ?`,
      [...params, limit],
    );

    const COMMISSION_PERCENTAGE = 0.08; // 8%

    return rows.map((r) => {
      const accumulated = parseFloat(r.accumulated_revenue || '0');
      const commissionValue = accumulated * COMMISSION_PERCENTAGE;
      const netRevenue = accumulated - commissionValue;

      return {
        provider_id: parseInt(r.provider_id, 10) || 0,
        provider_name: r.provider_name,
        provider_user_id: r.provider_user_id != null ? parseInt(r.provider_user_id, 10) : null,
        provider_user_name: r.provider_user_name ?? null,
        accumulated_revenue: accumulated,
        commission_percentage: COMMISSION_PERCENTAGE,
        commission_value: commissionValue,
        net_revenue: netRevenue,
        total_bookings: parseInt(r.total_bookings, 10) || 0,
      };
    });
  }

  async update(
    id: number,
    updateBookingDto: UpdateBookingDto,
    userId?: number,
  ): Promise<Booking> {
    const booking = await this.findOne(id);

    // Store old status for comparison
    const oldStatus = booking.status;

    Object.assign(booking, updateBookingDto);

    if (userId) {
      booking.updated_by = userId;
    }

    // Handle status changes
    if (updateBookingDto.status && updateBookingDto.status !== oldStatus) {
      this.handleStatusChange(
        booking,
        oldStatus,
        updateBookingDto.status,
        userId,
      );
    }

    return await this.bookingRepository.save(booking);
  }

  async confirmBooking(
    id: number,
    userId: number,
    notes?: string,
    req?: any,
  ): Promise<Booking> {
    const booking = await this.findOne(id);

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Only pending bookings can be confirmed');
    }

    booking.status = BookingStatus.CONFIRMED;
    booking.confirmed_at = DateUtil.nowAsDate();
    booking.confirmed_by = userId;
    booking.updated_by = userId;

    if (notes) {
      booking.provider_notes = notes;
    }

    const savedBooking = await this.bookingRepository.save(booking);

    // Registrar métrica de booking confirmado
    this.metricsService.record({
      metricType: MetricType.BOOKING_CONFIRMED,
      entityType: 'booking',
      entityId: savedBooking.id,
      userId,
      metadata: {
        produto_id: savedBooking.produto_id,
        booking_date: savedBooking.booking_date,
      },
      req,
    });

    // Enviar emails de confirmação
    try {
      const userEmail = booking?.user?.email;
      const provider = booking?.produto?.provider?.id
        ? await this.providerRepository.findOne({ where: { id: booking.produto.provider.id }, relations: ['owner'] })
        : null;
      const providerOwnerEmail = provider?.owner?.email;

      if (userEmail) {
        setTimeout(() => {
          this.emailService
            .sendBookingConfirmedEmail(userEmail, savedBooking, booking?.produto, provider)
            .catch(err => console.warn('Falha ao enviar email de confirmação para usuário:', err));
        }, 0);
      }

      if (providerOwnerEmail) {
        setTimeout(() => {
          this.emailService
            .sendBookingConfirmedEmail(providerOwnerEmail, savedBooking, booking?.produto, provider)
            .catch(err => console.warn('Falha ao enviar email de confirmação para provider:', err));
        }, 0);
      }
    } catch (e) {
      console.warn('Erro ao preparar envio de emails de confirmação:', e);
    }

    return savedBooking;
  }

  async cancelBooking(
    id: number,
    cancelDto: CancelBookingDto,
    userId: number,
    req?: any,
  ): Promise<Booking> {
    const booking = await this.findOne(id);

    if (
      ![BookingStatus.PENDING, BookingStatus.CONFIRMED].includes(booking.status)
    ) {
      throw new BadRequestException(
        'Only pending or confirmed bookings can be cancelled',
      );
    }

    if (booking.user_id !== userId) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (!user) {
        throw new ForbiddenException('You can only cancel your own bookings');
      }

      const isAdmin = [UserType.ADMIN, UserType.CONTENT_MANAGER].includes(user.user_type);
      if (isAdmin) {
        // allowed
      } else if (user.user_type === UserType.PROVIDER) {
        const providerId = booking?.produto?.provider?.id ?? (booking?.produto as any)?.provider_id;
        let allowed = false;
        if (providerId) {
          const ownerUserId = booking?.produto?.provider?.owner_user_id ?? null;
          if (ownerUserId === userId) {
            allowed = true;
          } else {
            const providerUser = await this.providerUserRepository.findOne({ where: { user_id: userId, provider_id: providerId, is_active: true } });
            if (providerUser) {
              allowed = true;
            }
          }
        }

        if (!allowed) {
          throw new ForbiddenException('You can only cancel bookings for your provider products');
        }
      } else {
        throw new ForbiddenException('You can only cancel your own bookings');
      }
    }

    // Calculate cancellation fee based on policy and timing
    const cancellationFee = this.calculateCancellationFeeAtCancellation(
      booking.cancellation_policy_snapshot,
      booking.total_price,
      booking.booking_date,
    );

    booking.status = BookingStatus.CANCELLED;
    booking.cancelled_at = new Date();
    booking.cancelled_by = userId;
    booking.cancellation_reason = cancelDto.reason || ''; // CORREÇÃO 2: fornecer valor padrão
    booking.cancellation_fee = cancellationFee;
    booking.updated_by = userId;

    // Update payment status if needed
    if (
      booking.payment_status === PaymentStatus.PAID &&
      cancellationFee < booking.total_price
    ) {
      booking.payment_status = PaymentStatus.REFUNDED;
    }

    const savedBooking = await this.bookingRepository.save(booking);

    // Registrar métrica de booking cancelado
    this.metricsService.record({
      metricType: MetricType.BOOKING_CANCELLED,
      entityType: 'booking',
      entityId: savedBooking.id,
      userId,
      metadata: {
        produto_id: savedBooking.produto_id,
        cancellation_reason: cancelDto.reason,
        cancellation_fee: cancellationFee,
      },
      req,
    });

    // Enviar emails de cancelamento
    try {
      const userEmail = booking?.user?.email;
      const provider = booking?.produto?.provider?.id
        ? await this.providerRepository.findOne({ where: { id: booking.produto.provider.id }, relations: ['owner'] })
        : null;
      const providerOwnerEmail = provider?.owner?.email;

      if (userEmail) {
        setTimeout(() => {
          this.emailService
            .sendBookingCancelledEmail(userEmail, savedBooking, booking?.produto, provider)
            .catch(err => console.warn('Falha ao enviar email de cancelamento para usuário:', err));
        }, 0);
      }

      if (providerOwnerEmail) {
        setTimeout(() => {
          this.emailService
            .sendBookingCancelledEmail(providerOwnerEmail, savedBooking, booking?.produto, provider)
            .catch(err => console.warn('Falha ao enviar email de cancelamento para provider:', err));
        }, 0);
      }
    } catch (e) {
      console.warn('Erro ao preparar envio de emails de cancelamento:', e);
    }

    return savedBooking;
  }

  async remove(id: number, userId?: number): Promise<void> {
    const booking = await this.findOne(id);
    booking.deleted_at = new Date();
    if (userId) {
      booking.deleted_by = userId;
    }
    await this.bookingRepository.save(booking);
  }

  private async generateBookingCode(): Promise<string> {
    const prefix = 'BK';
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    // Get count of bookings today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const count = await this.bookingRepository.count({
      where: {
        created_at: Between(today, tomorrow),
      },
    });

    const sequence = (count + 1).toString().padStart(3, '0');
    return `${prefix}${date}${sequence}`;
  }

  private calculateCancellationFee(policy: CancellationPolicy, totalPrice: number): number {
    if (!policy || !policy.fee_percentage) {
      return 0;
    }

    return (totalPrice * policy.fee_percentage) / 100;
  }

  private calculateCancellationFeeAtCancellation(
    policy: CancellationPolicy,
    totalPrice: number,
    bookingDate: Date,
  ): number {
    if (!policy) {
      return 0;
    }

    const now = new Date();
    const booking = new Date(bookingDate);
    const hoursUntilBooking =
      (booking.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Free cancellation period
    if (
      policy.free_cancellation_hours &&
      hoursUntilBooking > policy.free_cancellation_hours
    ) {
      return 0;
    }

    // Progressive fee based on time
    if (policy.progressive_fees) {
      for (const tier of policy.progressive_fees) {
        if (hoursUntilBooking <= tier.hours_before) {
          return (totalPrice * tier.fee_percentage) / 100;
        }
      }
    }

    // Default fee
    return policy.default_fee_percentage
      ? (totalPrice * policy.default_fee_percentage) / 100
      : 0;
  }

  private handleStatusChange(
    booking: Booking,
    oldStatus: BookingStatus,
    newStatus: BookingStatus,
    userId?: number,
  ): void {
    switch (newStatus) {
      case BookingStatus.CONFIRMED:
        booking.confirmed_at = new Date();
        if (userId !== undefined) {
          // CORREÇÃO 3: verificar se userId não é undefined
          booking.confirmed_by = userId;
        }
        break;
      case BookingStatus.CANCELLED:
        booking.cancelled_at = new Date();
        if (userId !== undefined) {
          booking.cancelled_by = userId;
        }
        break;
      case BookingStatus.COMPLETED:
        break;
    }
  }

  private transformUserData(user: User): UserResponseDto | null {
    if (!user) return null;
    
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      user_type: user.user_type,
      is_active: user.is_active,
      email_verified: user.email_verified,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }

  private transformBookingData(booking: Booking): any {
    // Create a proper deep copy and transform user data
    const transformedBooking = {
      ...booking,
      user: booking.user ? this.transformUserData(booking.user) : null,
      produto: booking.produto ? {
        ...booking.produto,
        provider: booking.produto.provider ? {
          ...booking.produto.provider,
          user: booking.produto.provider.owner ? this.transformUserData(booking.produto.provider.owner) : null
        } : null
      } : null
    };
    
    return transformedBooking;
  }
}
