import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual, IsNull } from 'typeorm';
import { Metric, MetricType } from '../../entities/metric.entity';
import { Booking, BookingStatus } from '../../entities/booking.entity';
import { Review } from '../../entities/review.entity';
import { Produtos } from '../../entities/produto.entity';
import { Provider } from '../../entities/provider.entity';
import { User } from '../../entities/user.entity';
import { ProviderCommission } from '../../entities/provider-commission.entity';
import { Session } from '../../entities/session.entity';
import { Country } from '../../entities/country.entity';
import { AnalyticsPeriod, AnalyticsPeriodDto } from './dto/analytics-period.dto';
import { ViewsAnalyticsResponseDto, ProductViewDetail, UserViewProfile, TopProduct, TopProvider } from './dto/views-analytics.dto';
import { BookingsAnalyticsResponseDto, BookingStatusSummary, CancellationDetail, ProviderBookingSummary, BookingDetail } from './dto/bookings-analytics.dto';
import { RevenueAnalyticsResponseDto, ProviderRevenue, UserSpending, CommissionDetail } from './dto/revenue-analytics.dto';
import { ReviewsAnalyticsResponseDto, ProviderReviewSummary, ProductReviewSummary, ReviewFeedback } from './dto/reviews-analytics.dto';
import { GeneralMetricsResponseDto, ConversionRate, TrafficSourceData, BounceRate, UserExperience } from './dto/general-metrics.dto';
import { UpdateCommissionDto } from './dto/update-commission.dto';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Metric)
    private metricRepository: Repository<Metric>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ProviderCommission)
    private commissionRepository: Repository<ProviderCommission>,
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(Country)
    private countryRepository: Repository<Country>,
  ) {}

  private getDateRange(period: AnalyticsPeriod, startDate?: string, endDate?: string): { start: Date; end: Date } {
    const now = new Date();
    let start: Date;
    let end: Date = new Date(now);

    if (period === AnalyticsPeriod.CUSTOM) {
      if (!startDate || !endDate) {
        throw new Error('start_date e end_date são obrigatórios para período custom');
      }
      start = new Date(startDate);
      end = new Date(endDate);
    } else {
      switch (period) {
        case AnalyticsPeriod.DAILY:
          start = new Date(now);
          start.setHours(0, 0, 0, 0);
          break;
        case AnalyticsPeriod.WEEKLY:
          start = new Date(now);
          start.setDate(now.getDate() - 7);
          start.setHours(0, 0, 0, 0);
          break;
        case AnalyticsPeriod.QUARTERLY:
          start = new Date(now);
          start.setMonth(now.getMonth() - 3);
          start.setHours(0, 0, 0, 0);
          break;
        case AnalyticsPeriod.SEMIANNUAL:
          start = new Date(now);
          start.setMonth(now.getMonth() - 6);
          start.setHours(0, 0, 0, 0);
          break;
        case AnalyticsPeriod.ANNUAL:
          start = new Date(now);
          start.setFullYear(now.getFullYear() - 1);
          start.setHours(0, 0, 0, 0);
          break;
        default:
          start = new Date(now);
          start.setDate(now.getDate() - 30);
          start.setHours(0, 0, 0, 0);
      }
    }

    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  async getViewsAnalytics(periodDto: AnalyticsPeriodDto): Promise<ViewsAnalyticsResponseDto> {
    const { start, end } = this.getDateRange(periodDto.period, periodDto.start_date, periodDto.end_date);

    const totalViews = await this.metricRepository.count({
      where: {
        metric_type: MetricType.PRODUTO_VIEW,
        created_at: Between(start, end),
      },
    });

    const productViewsQuery = await this.metricRepository
      .createQueryBuilder('metric')
      .select('metric.entity_id', 'produto_id')
      .addSelect('COUNT(*)', 'total_views')
      .leftJoin('products', 'produto', 'produto.id = metric.entity_id')
      .leftJoin('providers', 'provider', 'provider.id = produto.provider_id')
      .addSelect('produto.name', 'produto_name')
      .addSelect('provider.id', 'provider_id')
      .addSelect('provider.company_name', 'provider_name')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('produto.deleted_at IS NULL')
      .groupBy('metric.entity_id')
      .getRawMany();

    const bookingsByProduct = await this.bookingRepository
      .createQueryBuilder('booking')
      .select('produto.id', 'produto_id')
      .addSelect('COUNT(*)', 'total_bookings')
      .leftJoin('booking.produto', 'produto')
      .where('booking.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .groupBy('produto.id')
      .getRawMany();

    const bookingsMap = new Map(bookingsByProduct.map(b => [b.produto_id, parseInt(b.total_bookings)]));

    const productViews: ProductViewDetail[] = productViewsQuery.map(p => ({
      produto_id: p.produto_id,
      produto_name: p.produto_name,
      provider_id: p.provider_id,
      provider_name: p.provider_name,
      total_views: parseInt(p.total_views),
      total_bookings: bookingsMap.get(p.produto_id) || 0,
    }));

    const userViewsQuery = await this.metricRepository
      .createQueryBuilder('metric')
      .select('metric.user_id', 'user_id')
      .addSelect('COUNT(*)', 'total_views')
      .leftJoin('users', 'user', 'user.id = metric.user_id')
      .leftJoin('countries', 'country', 'country.id = user.country_id')
      .addSelect('user.name', 'user_name')
      .addSelect('user.email', 'user_email')
      .addSelect('country.id', 'country_id')
      .addSelect('country.name', 'country_name')
      .addSelect('country.code', 'country_flag')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('metric.user_id IS NOT NULL')
      .groupBy('metric.user_id')
      .getRawMany();

    const userProfiles: UserViewProfile[] = userViewsQuery.map(u => ({
      user_id: u.user_id,
      user_name: u.user_name,
      user_email: u.user_email,
      country_id: u.country_id,
      country_name: u.country_name,
      country_flag: u.country_flag || '',
      total_views: parseInt(u.total_views),
    }));

    const topMostViewed = await this.metricRepository
      .createQueryBuilder('metric')
      .select('metric.entity_id', 'produto_id')
      .addSelect('COUNT(*)', 'total_views')
      .leftJoin('products', 'produto', 'produto.id = metric.entity_id')
      .leftJoin('providers', 'provider', 'provider.id = produto.provider_id')
      .addSelect('produto.name', 'produto_name')
      .addSelect('provider.id', 'provider_id')
      .addSelect('provider.company_name', 'provider_name')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('produto.deleted_at IS NULL')
      .groupBy('metric.entity_id')
      .orderBy('total_views', 'DESC')
      .limit(10)
      .getRawMany();

    const top10MostViewed: TopProduct[] = topMostViewed.map(p => ({
      produto_id: p.produto_id,
      produto_name: p.produto_name,
      provider_id: p.provider_id,
      provider_name: p.provider_name,
      total_views: parseInt(p.total_views),
    }));

    const topLeastViewed = await this.metricRepository
      .createQueryBuilder('metric')
      .select('metric.entity_id', 'produto_id')
      .addSelect('COUNT(*)', 'total_views')
      .leftJoin('products', 'produto', 'produto.id = metric.entity_id')
      .leftJoin('providers', 'provider', 'provider.id = produto.provider_id')
      .addSelect('produto.name', 'produto_name')
      .addSelect('provider.id', 'provider_id')
      .addSelect('provider.company_name', 'provider_name')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('produto.deleted_at IS NULL')
      .groupBy('metric.entity_id')
      .orderBy('total_views', 'ASC')
      .limit(10)
      .getRawMany();

    const top10LeastViewed: TopProduct[] = topLeastViewed.map(p => ({
      produto_id: p.produto_id,
      produto_name: p.produto_name,
      provider_id: p.provider_id,
      provider_name: p.provider_name,
      total_views: parseInt(p.total_views),
    }));

    const topProviders = await this.metricRepository
      .createQueryBuilder('metric')
      .select('provider.id', 'provider_id')
      .addSelect('provider.company_name', 'provider_name')
      .addSelect('COUNT(*)', 'total_views')
      .leftJoin('products', 'produto', 'produto.id = metric.entity_id')
      .leftJoin('providers', 'provider', 'provider.id = produto.provider_id')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('produto.deleted_at IS NULL')
      .andWhere('provider.deleted_at IS NULL')
      .groupBy('provider.id')
      .orderBy('total_views', 'DESC')
      .limit(10)
      .getRawMany();

    const top10Providers: TopProvider[] = topProviders.map(p => ({
      provider_id: p.provider_id,
      provider_name: p.provider_name,
      total_views: parseInt(p.total_views),
    }));

    return {
      period: periodDto.period,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      total_views: totalViews,
      product_views: productViews,
      user_profiles: userProfiles,
      top_10_most_viewed: top10MostViewed,
      top_10_least_viewed: top10LeastViewed,
      top_10_providers_by_views: top10Providers,
    };
  }

  async getBookingsAnalytics(periodDto: AnalyticsPeriodDto): Promise<BookingsAnalyticsResponseDto> {
    const { start, end } = this.getDateRange(periodDto.period, periodDto.start_date, periodDto.end_date);

    const totalBookings = await this.bookingRepository.count({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
      },
    });

    const confirmed = await this.bookingRepository.count({
      where: { status: BookingStatus.CONFIRMED, created_at: Between(start, end), deleted_at: IsNull() },
    });
    const cancelled = await this.bookingRepository.count({
      where: { status: BookingStatus.CANCELLED, created_at: Between(start, end), deleted_at: IsNull() },
    });
    const pending = await this.bookingRepository.count({
      where: { status: BookingStatus.PENDING, created_at: Between(start, end), deleted_at: IsNull() },
    });
    const completed = await this.bookingRepository.count({
      where: { status: BookingStatus.COMPLETED, created_at: Between(start, end), deleted_at: IsNull() },
    });

    const statusSummary: BookingStatusSummary = {
      confirmed,
      cancelled,
      pending,
      completed,
    };

    const revenueResult = await this.bookingRepository
      .createQueryBuilder('booking')
      .select('SUM(booking.total_price)', 'total')
      .where('booking.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('booking.deleted_at IS NULL')
      .getRawOne();

    const totalRevenue = parseFloat(revenueResult?.total || '0');

    const cancellations = await this.bookingRepository.find({
      where: {
        status: BookingStatus.CANCELLED,
        created_at: Between(start, end),
        deleted_at: IsNull(),
      },
      relations: ['produto', 'produto.provider'],
    });

    const cancellationDetails: CancellationDetail[] = cancellations.map(b => ({
      booking_id: b.id,
      cancellation_reason: b.cancellation_reason || 'Não especificado',
      cancelled_at: b.cancelled_at || b.updated_at,
    }));

    const providerBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .select('provider.id', 'provider_id')
      .addSelect('provider.company_name', 'provider_name')
      .addSelect('COUNT(*)', 'total_bookings')
      .addSelect('SUM(booking.total_price)', 'total_revenue')
      .leftJoin('booking.produto', 'produto')
      .leftJoin('produto.provider', 'provider')
      .where('booking.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('produto.deleted_at IS NULL')
      .groupBy('provider.id')
      .getRawMany();

    const providerSummary: ProviderBookingSummary[] = providerBookings.map(p => ({
      provider_id: p.provider_id,
      provider_name: p.provider_name,
      total_bookings: parseInt(p.total_bookings),
      total_revenue: parseFloat(p.total_revenue || '0'),
    }));

    const bookings = await this.bookingRepository.find({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
      },
      relations: ['user', 'produto', 'produto.provider'],
    });

    const bookingDetails: BookingDetail[] = bookings.map(b => ({
      booking_id: b.id,
      booking_code: b.booking_code,
      user_id: b.user_id,
      user_name: b.user.name,
      user_email: b.user.email,
      provider_id: b.produto.provider_id,
      provider_name: b.produto.provider.company_name,
      produto_id: b.produto_id,
      produto_name: b.produto.name,
      booking_date: b.booking_date,
      start_date: b.start_date,
      end_date: b.end_date,
      total_price: parseFloat(b.total_price.toString()),
      currency: b.currency,
      status: b.status,
    }));

    return {
      period: periodDto.period,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      total_bookings: totalBookings,
      total_revenue: totalRevenue,
      status_summary: statusSummary,
      cancellations: cancellationDetails,
      provider_summary: providerSummary,
      booking_details: bookingDetails,
    };
  }

  async getRevenueAnalytics(periodDto: AnalyticsPeriodDto): Promise<RevenueAnalyticsResponseDto> {
    const { start, end } = this.getDateRange(periodDto.period, periodDto.start_date, periodDto.end_date);

    const revenueResult = await this.bookingRepository
      .createQueryBuilder('booking')
      .select('SUM(booking.total_price)', 'total')
      .where('booking.created_at BETWEEN :start AND :end', { start, end })
      .andWhere('booking.deleted_at IS NULL')
      .andWhere('booking.status != :cancelled', { cancelled: BookingStatus.CANCELLED })
      .getRawOne();

    const totalRevenue = parseFloat(revenueResult?.total || '0');

    const bookings = await this.bookingRepository.find({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
        status: BookingStatus.CONFIRMED,
      },
      relations: ['produto', 'produto.provider'],
    });

    const commissions = await this.commissionRepository.find({
      where: { is_active: true, deleted_at: IsNull() },
    });

    const commissionMap = new Map(commissions.map(c => [c.provider_id, parseFloat(c.commission_rate.toString())]));

    const providerRevenueMap = new Map<number, { provider: Provider; revenue: number; bookings: Booking[] }>();

    bookings.forEach(booking => {
      const providerId = booking.produto.provider_id;
      if (!providerRevenueMap.has(providerId)) {
        providerRevenueMap.set(providerId, {
          provider: booking.produto.provider,
          revenue: 0,
          bookings: [],
        });
      }
      const entry = providerRevenueMap.get(providerId)!;
      entry.revenue += parseFloat(booking.total_price.toString());
      entry.bookings.push(booking);
    });

    const providerRevenues: ProviderRevenue[] = Array.from(providerRevenueMap.values()).map(entry => {
      const commissionRate = commissionMap.get(entry.provider.id) || 8.0; // Default 8%
      const commissionAmount = (entry.revenue * commissionRate) / 100;

      return {
        provider_id: entry.provider.id,
        provider_name: entry.provider.company_name,
        total_revenue: entry.revenue,
        commission_rate: commissionRate,
        commission_amount: commissionAmount,
      };
    });

    const userSpendingsMap = new Map<number, { user: User; spent: number; bookings: number }>();

    bookings.forEach(booking => {
      if (!userSpendingsMap.has(booking.user_id)) {
        userSpendingsMap.set(booking.user_id, {
          user: booking.user,
          spent: 0,
          bookings: 0,
        });
      }
      const entry = userSpendingsMap.get(booking.user_id)!;
      entry.spent += parseFloat(booking.total_price.toString());
      entry.bookings += 1;
    });

    const userSpendings: UserSpending[] = Array.from(userSpendingsMap.values()).map(entry => ({
      user_id: entry.user.id,
      user_name: entry.user.name,
      user_email: entry.user.email,
      total_spent: entry.spent,
      total_bookings: entry.bookings,
    }));

    const commissionDetails: CommissionDetail[] = bookings.map(booking => {
      const commissionRate = commissionMap.get(booking.produto.provider_id) || 8.0;
      const commissionAmount = (parseFloat(booking.total_price.toString()) * commissionRate) / 100;

      return {
        booking_id: booking.id,
        booking_code: booking.booking_code,
        provider_id: booking.produto.provider_id,
        provider_name: booking.produto.provider.company_name,
        booking_amount: parseFloat(booking.total_price.toString()),
        commission_rate: commissionRate,
        commission_amount: commissionAmount,
      };
    });

    const totalCommissions = commissionDetails.reduce((sum, c) => sum + c.commission_amount, 0);

    const providerCommissionsDue: ProviderRevenue[] = providerRevenues.map(pr => ({
      ...pr,
      commission_amount: pr.commission_amount,
    }));

    return {
      period: periodDto.period,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      total_revenue: totalRevenue,
      provider_revenues: providerRevenues,
      user_spendings: userSpendings,
      total_commissions: totalCommissions,
      commission_details: commissionDetails,
      provider_commissions_due: providerCommissionsDue,
    };
  }

  async getReviewsAnalytics(periodDto: AnalyticsPeriodDto): Promise<ReviewsAnalyticsResponseDto> {
    const { start, end } = this.getDateRange(periodDto.period, periodDto.start_date, periodDto.end_date);

    const reviews = await this.reviewRepository.find({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
        is_approved: true,
      },
      relations: ['user', 'produto', 'produto.provider'],
    });

    const providerReviewsMap = new Map<number, { provider: Provider; reviews: Review[]; ratings: number[] }>();

    reviews.forEach(review => {
      const providerId = review.produto.provider_id;
      if (!providerReviewsMap.has(providerId)) {
        providerReviewsMap.set(providerId, {
          provider: review.produto.provider,
          reviews: [],
          ratings: [],
        });
      }
      const entry = providerReviewsMap.get(providerId)!;
      entry.reviews.push(review);
      entry.ratings.push(review.rating);
    });

    const providerSummaries: ProviderReviewSummary[] = Array.from(providerReviewsMap.values()).map(entry => {
      const avgRating = entry.ratings.reduce((sum, r) => sum + r, 0) / entry.ratings.length;

      return {
        provider_id: entry.provider.id,
        provider_name: entry.provider.company_name,
        total_reviews: entry.reviews.length,
        average_rating: Math.round(avgRating * 100) / 100,
      };
    });

    const feedbacks: ReviewFeedback[] = reviews.map(r => ({
      review_id: r.id,
      user_id: r.user_id,
      user_name: r.user.name,
      provider_id: r.produto.provider_id,
      provider_name: r.produto.provider.company_name,
      produto_id: r.produto_id,
      produto_name: r.produto.name,
      rating: r.rating,
      title: r.title || '',
      comment: r.comment || '',
      created_at: r.created_at,
    }));

    const productReviewsMap = new Map<number, { produto: Produtos; reviews: Review[]; ratings: number[] }>();

    reviews.forEach(review => {
      if (!productReviewsMap.has(review.produto_id)) {
        productReviewsMap.set(review.produto_id, {
          produto: review.produto,
          reviews: [],
          ratings: [],
        });
      }
      const entry = productReviewsMap.get(review.produto_id)!;
      entry.reviews.push(review);
      entry.ratings.push(review.rating);
    });

    const productSummaries: ProductReviewSummary[] = Array.from(productReviewsMap.values()).map(entry => {
      const avgRating = entry.ratings.reduce((sum, r) => sum + r, 0) / entry.ratings.length;

      return {
        produto_id: entry.produto.id,
        produto_name: entry.produto.name,
        provider_id: entry.produto.provider_id,
        provider_name: entry.produto.provider.company_name,
        total_reviews: entry.reviews.length,
        average_rating: Math.round(avgRating * 100) / 100,
      };
    });

    return {
      period: periodDto.period,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      provider_summaries: providerSummaries,
      feedbacks: feedbacks,
      product_summaries: productSummaries,
    };
  }

  async getGeneralMetrics(periodDto: AnalyticsPeriodDto): Promise<GeneralMetricsResponseDto> {
    const { start, end } = this.getDateRange(periodDto.period, periodDto.start_date, periodDto.end_date);

    const totalViews = await this.metricRepository.count({
      where: {
        metric_type: MetricType.PRODUTO_VIEW,
        created_at: Between(start, end),
      },
    });

    const totalBookings = await this.bookingRepository.count({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
        status: BookingStatus.CONFIRMED,
      },
    });

    const conversionRate: ConversionRate = {
      total_views: totalViews,
      total_bookings: totalBookings,
      conversion_rate: totalViews > 0 ? (totalBookings / totalViews) * 100 : 0,
    };

    const totalVisits = await this.sessionRepository.count({
      where: {
        created_at: Between(start, end),
      },
    });

    const trafficSourcesRaw = await this.sessionRepository
      .createQueryBuilder('session')
      .select('session.traffic_source', 'source')
      .addSelect('COUNT(*)', 'total')
      .where('session.created_at BETWEEN :start AND :end', { start, end })
      .groupBy('session.traffic_source')
      .getRawMany();

    const totalSessions = trafficSourcesRaw.reduce((sum, t) => sum + parseInt(t.total), 0);

    const trafficSources: TrafficSourceData[] = trafficSourcesRaw.map(t => ({
      source: t.source,
      total_sessions: parseInt(t.total),
      percentage: totalSessions > 0 ? (parseInt(t.total) / totalSessions) * 100 : 0,
    }));

    const bouncedSessions = await this.sessionRepository.count({
      where: {
        created_at: Between(start, end),
        is_bounce: true,
      },
    });

    const bounceRate: BounceRate = {
      total_sessions: totalVisits,
      bounced_sessions: bouncedSessions,
      bounce_rate: totalVisits > 0 ? (bouncedSessions / totalVisits) * 100 : 0,
    };

    const reviews = await this.reviewRepository.find({
      where: {
        created_at: Between(start, end),
        deleted_at: IsNull(),
        is_approved: true,
      },
    });

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    const recommendedReviews = reviews.filter(r => r.rating >= 4).length;
    const recommendationRate = reviews.length > 0 ? (recommendedReviews / reviews.length) * 100 : 0;

    const userExperience: UserExperience = {
      average_rating: Math.round(avgRating * 100) / 100,
      total_reviews: reviews.length,
      recommendation_rate: Math.round(recommendationRate * 100) / 100,
    };

    return {
      period: periodDto.period,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      conversion_rate: conversionRate,
      total_visits: totalVisits,
      traffic_sources: trafficSources,
      bounce_rate: bounceRate,
      user_experience: userExperience,
    };
  }

  async updateProviderCommission(providerId: number, dto: UpdateCommissionDto, userId: number): Promise<ProviderCommission> {
    const provider = await this.providerRepository.findOne({ where: { id: providerId } });
    if (!provider) {
      throw new NotFoundException(`Provider com ID ${providerId} não encontrado`);
    }

    await this.commissionRepository.update(
      { provider_id: providerId, is_active: true },
      { is_active: false, updated_by: userId },
    );

    const commission = this.commissionRepository.create({
      provider_id: providerId,
      commission_rate: dto.commission_rate,
      notes: dto.notes,
      is_active: true,
      created_by: userId,
      updated_by: userId,
    });

    return await this.commissionRepository.save(commission);
  }

  async getProviderCommission(providerId: number): Promise<ProviderCommission | null> {
    return await this.commissionRepository.findOne({
      where: { provider_id: providerId, is_active: true, deleted_at: IsNull() },
    });
  }
}
