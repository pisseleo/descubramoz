import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Metric, MetricType } from '../../entities/metric.entity';
import { Request } from 'express';

export interface RecordMetricDto {
  metricType: MetricType;
  entityType?: string;
  entityId?: number;
  userId?: number;
  metadata?: any;
  req?: Request | any;
}

export interface MetricQuery {
  metricType?: MetricType | MetricType[];
  entityType?: string;
  entityId?: number;
  userId?: number;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
}

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);

  constructor(
    @InjectRepository(Metric)
    private metricRepository: Repository<Metric>,
  ) {}

  /**
   * Método genérico para registrar qualquer métrica
   */
  async record(dto: RecordMetricDto): Promise<Metric | undefined> {
    try {
      const metric = this.metricRepository.create({
        metric_type: dto.metricType,
        entity_type: dto.entityType,
        entity_id: dto.entityId,
        user_id: dto.userId,
        metadata: dto.metadata || {},
        ip_address: dto.req?.ip || dto.req?.connection?.remoteAddress,
        user_agent: dto.req?.get?.('user-agent') || dto.req?.headers?.['user-agent'],
      });

      return await this.metricRepository.save(metric);
    } catch (error) {
      // Não quebrar a aplicação se falhar ao salvar métrica
      this.logger.error(`Failed to record metric: ${error.message}`, error.stack);
      return undefined;
    }
  }

  /**
   * Registrar visualização de produto
   */
  async recordProdutoView(produtoId: number, userId?: number, req?: Request): Promise<void> {
    await this.record({
      metricType: MetricType.PRODUTO_VIEW,
      entityType: 'produto',
      entityId: produtoId,
      userId,
      req,
    });
  }

  /**
   * Registrar criação de reserva
   */
  async recordBookingCreated(bookingId: number, metadata: {
    produtoId: number;
    userId: number;
    totalPrice: number;
    currency?: string;
    providerId?: number;
  }, req?: Request): Promise<void> {
    await this.record({
      metricType: MetricType.BOOKING_CREATED,
      entityType: 'booking',
      entityId: bookingId,
      userId: metadata.userId,
      metadata: {
        produto_id: metadata.produtoId,
        provider_id: metadata.providerId,
        value: metadata.totalPrice,
        currency: metadata.currency || 'MZN',
      },
      req,
    });
  }

  /**
   * Registrar avaliação
   */
  async recordReviewCreated(reviewId: number, metadata: {
    produtoId: number;
    userId: number;
    rating: number;
    providerId?: number;
  }, req?: Request): Promise<void> {
    await this.record({
      metricType: MetricType.REVIEW_CREATED,
      entityType: 'review',
      entityId: reviewId,
      userId: metadata.userId,
      metadata: {
        produto_id: metadata.produtoId,
        provider_id: metadata.providerId,
        rating: metadata.rating,
      },
      req,
    });
  }

  /**
   * Registrar busca
   */
  async recordSearch(query: string, filters: any, resultCount: number, userId?: number, req?: Request): Promise<void> {
    await this.record({
      metricType: MetricType.SEARCH_PERFORMED,
      userId,
      metadata: {
        search_query: query,
        search_filters: filters,
        result_count: resultCount,
      },
      req,
    });
  }

  // ==================== ANALYTICS / REPORTS ====================

  /**
   * Obter visitas por local turístico
   */
  async getVisitsByLocation(startDate?: Date, endDate?: Date, limit: number = 10) {
    const queryBuilder = this.metricRepository
      .createQueryBuilder('metric')
      .select('metric.entity_id', 'produto_id')
      .addSelect('COUNT(*)', 'total_views')
      .where('metric.metric_type = :type', { type: MetricType.PRODUTO_VIEW })
      .andWhere('metric.entity_type = :entityType', { entityType: 'produto' })
      .groupBy('metric.entity_id')
      .orderBy('total_views', 'DESC')
      .limit(limit);

    if (startDate) {
      queryBuilder.andWhere('metric.created_at >= :startDate', { startDate });
    }
    if (endDate) {
      queryBuilder.andWhere('metric.created_at <= :endDate', { endDate });
    }

    return await queryBuilder.getRawMany();
  }

  /**
   * Obter reservas por período
   */
  async getBookingsByPeriod(startDate: Date, endDate: Date, groupBy: 'day' | 'week' | 'month' = 'day') {
    let dateFormat: string;
    switch (groupBy) {
      case 'week':
        dateFormat = '%Y-%u'; // Year-Week
        break;
      case 'month':
        dateFormat = '%Y-%m'; // Year-Month
        break;
      default:
        dateFormat = '%Y-%m-%d'; // Year-Month-Day
    }

    return await this.metricRepository
      .createQueryBuilder('metric')
      .select(`DATE_FORMAT(metric.created_at, '${dateFormat}')`, 'period')
      .addSelect('COUNT(*)', 'total_bookings')
      .addSelect('SUM(JSON_EXTRACT(metric.metadata, "$.value"))', 'total_revenue')
      .where('metric.metric_type = :type', { type: MetricType.BOOKING_CREATED })
      .andWhere('metric.created_at BETWEEN :startDate AND :endDate', { startDate, endDate })
      .groupBy('period')
      .orderBy('period', 'ASC')
      .getRawMany();
  }

  /**
   * Top 10 atrações mais populares
   */
  async getTopAttractions(startDate?: Date, endDate?: Date, limit: number = 10) {
    // Query complexa que une visualizações (entity_id) com bookings (metadata.produto_id)
    const query = `
      SELECT 
        produto_id,
        SUM(views) as views,
        SUM(bookings) as bookings,
        SUM(favorites) as favorites,
        (SUM(views) + SUM(bookings) + SUM(favorites)) as total_interactions
      FROM (
        -- Visualizações e favoritos (entity_id é o produto_id)
        SELECT 
          entity_id as produto_id,
          COUNT(CASE WHEN metric_type = 'produto_view' THEN 1 END) as views,
          0 as bookings,
          COUNT(CASE WHEN metric_type = 'produto_favorite' THEN 1 END) as favorites
        FROM metrics
        WHERE entity_type = 'produto'
          AND metric_type IN ('produto_view', 'produto_favorite')
          ${startDate ? `AND created_at >= '${startDate.toISOString()}'` : ''}
          ${endDate ? `AND created_at <= '${endDate.toISOString()}'` : ''}
        GROUP BY entity_id
        
        UNION ALL
        
        -- Bookings (produto_id está no metadata)
        SELECT 
          CAST(JSON_EXTRACT(metadata, '$.produto_id') AS UNSIGNED) as produto_id,
          0 as views,
          COUNT(*) as bookings,
          0 as favorites
        FROM metrics
        WHERE metric_type = 'booking_created'
          AND JSON_EXTRACT(metadata, '$.produto_id') IS NOT NULL
          ${startDate ? `AND created_at >= '${startDate.toISOString()}'` : ''}
          ${endDate ? `AND created_at <= '${endDate.toISOString()}'` : ''}
        GROUP BY produto_id
      ) as combined
      GROUP BY produto_id
      ORDER BY total_interactions DESC
      LIMIT ${limit}
    `;

    return await this.metricRepository.query(query);
  }

  /**
   * Satisfação dos usuários (média de avaliações)
   */
  async getUserSatisfaction(produtoId?: number, providerId?: number, startDate?: Date, endDate?: Date) {
    const queryBuilder = this.metricRepository
      .createQueryBuilder('metric')
      .select('AVG(JSON_EXTRACT(metric.metadata, "$.rating"))', 'average_rating')
      .addSelect('COUNT(*)', 'total_reviews')
      .addSelect('SUM(CASE WHEN JSON_EXTRACT(metric.metadata, "$.rating") >= 4 THEN 1 ELSE 0 END)', 'positive_reviews')
      .addSelect('SUM(CASE WHEN JSON_EXTRACT(metric.metadata, "$.rating") <= 2 THEN 1 ELSE 0 END)', 'negative_reviews')
      .where('metric.metric_type = :type', { type: MetricType.REVIEW_CREATED });

    if (produtoId) {
      queryBuilder.andWhere('JSON_EXTRACT(metric.metadata, "$.produto_id") = :produtoId', { produtoId });
    }

    if (providerId) {
      queryBuilder.andWhere('JSON_EXTRACT(metric.metadata, "$.provider_id") = :providerId', { providerId });
    }

    if (startDate) {
      queryBuilder.andWhere('metric.created_at >= :startDate', { startDate });
    }
    if (endDate) {
      queryBuilder.andWhere('metric.created_at <= :endDate', { endDate });
    }

    return await queryBuilder.getRawOne();
  }

  /**
   * Taxa de conversão de visitas em reservas
   */
  async getConversionRate(produtoId?: number, providerId?: number, startDate?: Date, endDate?: Date) {
    // Query que une visualizações com bookings corretamente
    const query = `
      SELECT 
        v.produto_id,
        COALESCE(v.total_views, 0) as total_views,
        COALESCE(b.total_bookings, 0) as total_bookings,
        ROUND(
          (COALESCE(b.total_bookings, 0) / NULLIF(COALESCE(v.total_views, 0), 0)) * 100,
          2
        ) as conversion_rate
      FROM (
        -- Visualizações
        SELECT 
          entity_id as produto_id,
          COUNT(*) as total_views
        FROM metrics
        WHERE metric_type = 'produto_view'
          AND entity_type = 'produto'
          ${produtoId ? `AND entity_id = ${produtoId}` : ''}
          ${startDate ? `AND created_at >= '${startDate.toISOString()}'` : ''}
          ${endDate ? `AND created_at <= '${endDate.toISOString()}'` : ''}
        GROUP BY entity_id
      ) v
      LEFT JOIN (
        -- Bookings
        SELECT 
          CAST(JSON_EXTRACT(metadata, '$.produto_id') AS UNSIGNED) as produto_id,
          COUNT(*) as total_bookings
        FROM metrics
        WHERE metric_type = 'booking_created'
          AND JSON_EXTRACT(metadata, '$.produto_id') IS NOT NULL
          ${produtoId ? `AND CAST(JSON_EXTRACT(metadata, '$.produto_id') AS UNSIGNED) = ${produtoId}` : ''}
          ${providerId ? `AND CAST(JSON_EXTRACT(metadata, '$.provider_id') AS UNSIGNED) = ${providerId}` : ''}
          ${startDate ? `AND created_at >= '${startDate.toISOString()}'` : ''}
          ${endDate ? `AND created_at <= '${endDate.toISOString()}'` : ''}
        GROUP BY produto_id
      ) b ON v.produto_id = b.produto_id
      WHERE v.total_views > 0
      ORDER BY conversion_rate DESC
    `;

    return await this.metricRepository.query(query);
  }

  /**
   * Dashboard geral de métricas
   */
  async getDashboardMetrics(startDate: Date, endDate: Date) {
    const [
      totalViews,
      totalBookings,
      totalReviews,
      topAttractions,
      bookingsByPeriod,
      satisfaction,
      conversionRate,
    ] = await Promise.all([
      this.metricRepository.count({
        where: {
          metric_type: MetricType.PRODUTO_VIEW,
          created_at: Between(startDate, endDate),
        },
      }),
      this.metricRepository.count({
        where: {
          metric_type: MetricType.BOOKING_CREATED,
          created_at: Between(startDate, endDate),
        },
      }),
      this.metricRepository.count({
        where: {
          metric_type: MetricType.REVIEW_CREATED,
          created_at: Between(startDate, endDate),
        },
      }),
      this.getTopAttractions(startDate, endDate, 10),
      this.getBookingsByPeriod(startDate, endDate, 'day'),
      this.getUserSatisfaction(undefined, undefined, startDate, endDate),
      this.getConversionRate(undefined, undefined, startDate, endDate),
    ]);

    return {
      period: {
        start: startDate,
        end: endDate,
      },
      overview: {
        total_views: totalViews,
        total_bookings: totalBookings,
        total_reviews: totalReviews,
        average_rating: satisfaction?.average_rating || 0,
      },
      top_attractions: topAttractions,
      bookings_by_period: bookingsByPeriod,
      satisfaction_metrics: satisfaction,
      conversion_metrics: {
        overall_conversion: conversionRate.length > 0
          ? conversionRate.reduce((sum, item) => sum + parseFloat(item.conversion_rate || 0), 0) / conversionRate.length
          : 0,
        by_product: conversionRate,
      },
    };
  }
}

