import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum TrafficSource {
  ORGANIC = 'organic',
  PAID = 'paid',
  SOCIAL = 'social',
  REFERRAL = 'referral',
  DIRECT = 'direct',
  EMAIL = 'email',
  OTHER = 'other',
}

@Entity('sessions')
@Index(['created_at'])
@Index(['user_id'])
@Index(['traffic_source'])
export class Session {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  user_id: number;

  @Column({ length: 100, nullable: true })
  session_id: string;

  @Column({
    type: 'enum',
    enum: TrafficSource,
    default: TrafficSource.DIRECT,
  })
  traffic_source: TrafficSource;

  @Column({ length: 500, nullable: true })
  referrer: string;

  @Column({ length: 100, nullable: true })
  utm_source: string;

  @Column({ length: 100, nullable: true })
  utm_medium: string;

  @Column({ length: 100, nullable: true })
  utm_campaign: string;

  @Column({ length: 45, nullable: true })
  ip_address: string;

  @Column({ type: 'text', nullable: true })
  user_agent: string;

  @Column({ length: 10, nullable: true })
  device_type: string;

  @Column({ length: 50, nullable: true })
  browser: string;

  @Column({ length: 50, nullable: true })
  os: string;

  @Column({ length: 10, nullable: true })
  country_code: string;

  @Column({ type: 'int', default: 0 })
  page_views: number;

  @Column({ type: 'int', default: 0 })
  interactions: number;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_bounce: boolean;

  @Column({ type: 'int', nullable: true, comment: 'Duração da sessão em segundos' })
  duration: number;

  @CreateDateColumn()
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  ended_at: Date;
}

