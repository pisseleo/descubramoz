import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

// Tipos de métricas
export enum MetricType {
  // Visualizações
  PRODUTO_VIEW = 'produto_view',
  PROVIDER_VIEW = 'provider_view',
  CATEGORY_VIEW = 'category_view',
  
  // Interações
  PRODUTO_FAVORITE = 'produto_favorite',
  PRODUTO_UNFAVORITE = 'produto_unfavorite',
  PRODUTO_SHARE = 'produto_share',
  
  // Reservas
  BOOKING_CREATED = 'booking_created',
  BOOKING_CONFIRMED = 'booking_confirmed',
  BOOKING_CANCELLED = 'booking_cancelled',
  BOOKING_COMPLETED = 'booking_completed',
  BOOKING_NO_SHOW = 'booking_no_show',
  
  // Avaliações
  REVIEW_CREATED = 'review_created',
  REVIEW_UPDATED = 'review_updated',
  REVIEW_DELETED = 'review_deleted',
  
  // Conversão
  VIEW_TO_BOOKING = 'view_to_booking',
  FAVORITE_TO_BOOKING = 'favorite_to_booking',
  
  // Pagamentos
  PAYMENT_INITIATED = 'payment_initiated',
  PAYMENT_SUCCESS = 'payment_success',
  PAYMENT_FAILED = 'payment_failed',
  
  // Busca
  SEARCH_PERFORMED = 'search_performed',
  SEARCH_RESULT_CLICKED = 'search_result_clicked',
  
  // Sistema
  USER_REGISTRATION = 'user_registration',
  USER_LOGIN = 'user_login',
  PROVIDER_REGISTRATION = 'provider_registration',
}

// Entidade principal
@Entity('metrics')
@Index(['metric_type', 'created_at'])
@Index(['entity_type', 'entity_id'])
@Index(['user_id'])
@Index(['created_at'])
export class Metric {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: MetricType,
  })
  @Index()
  metric_type: MetricType;

  // Entidade relacionada (ex: produto, booking, user, provider)
  @Column({ length: 50, nullable: true })
  entity_type: string;

  @Column({ nullable: true })
  entity_id: number;

  // Usuário que gerou a métrica (se aplicável)
  @Column({ nullable: true })
  @Index()
  user_id: number;

  // Dados adicionais em JSON (flexível para diferentes tipos de métricas)
  @Column({
    type: 'json',
    nullable: true,
    comment: 'Metadados adicionais da métrica (location, device, rating, price, etc.)',
  })
  metadata: {
    // Localização
    country_id?: number;
    province_id?: number;
    district_id?: number;
    city_id?: number;
    
    // Provider/Produto
    provider_id?: number;
    produto_id?: number;
    category_id?: number;
    subcategory_id?: number;
    
    // Valores monetários
    value?: number;
    currency?: string;
    
    // Avaliação
    rating?: number;
    
    // Origem da métrica
    source?: string; // 'web', 'mobile', 'api'
    referrer?: string;
    
    // Dados de busca
    search_query?: string;
    search_filters?: any;
    result_count?: number;
    
    // Qualquer outro dado relevante
    [key: string]: any;
  };

  // IP do usuário (para analytics)
  @Column({ length: 45, nullable: true })
  ip_address: string;

  // User agent (para identificar dispositivo)
  @Column({ type: 'text', nullable: true })
  user_agent: string;

  // Timestamp
  @CreateDateColumn()
  @Index()
  created_at: Date;
}

