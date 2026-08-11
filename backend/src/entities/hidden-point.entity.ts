import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export enum HiddenPointType {
  PROVIDER = 'provider',
  TOURIST_POINT = 'tourist_point',
  AUXILIARY_SERVICE = 'auxiliary_service',
  CUSTOM = 'custom',
}

export enum HiddenPointReason {
  INACCURATE_LOCATION = 'inaccurate_location',
  CLOSED = 'closed',
  TEMPORARY_CLOSURE = 'temporary_closure',
  INAPPROPRIATE_CONTENT = 'inappropriate_content',
  DUPLICATE = 'duplicate',
  OTHER = 'other',
}

@Entity('hidden_points')
export class HiddenPoint {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: HiddenPointType,
    default: HiddenPointType.CUSTOM,
  })
  type: HiddenPointType;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 8 })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8 })
  longitude: number;

  @Column({
    type: 'enum',
    enum: HiddenPointReason,
    default: HiddenPointReason.OTHER,
  })
  reason: HiddenPointReason;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  original_provider_id: number;

  @Column({ nullable: true })
  original_produto_id: number;

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @Column({ nullable: true })
  created_by: number;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ nullable: true })
  updated_by: number;

  @DeleteDateColumn()
  deleted_at: Date;

  @Column({ nullable: true })
  deleted_by: number;
}
