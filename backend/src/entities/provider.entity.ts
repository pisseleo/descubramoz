import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
} from 'typeorm';
import type { User } from './user.entity';
import type { Produtos } from './produto.entity';

export enum ProviderStatus {
  REJECTED = 'Rejected',
  PENDING = 'Pending',
  APPROVED = 'Approved',
}

@Entity('providers')
export class Provider {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  owner_user_id: number | null;

  @Column({ length: 200 })
  company_name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 20, nullable: true })
  company_phone: string;

  @Column({ length: 150, nullable: true })
  company_email: string;

  @Column({ length: 255, nullable: true })
  website: string;

  @Column({ length: 100, nullable: true })
  service_type: string;

  @Column({ length: 20, nullable: true })
  nuit: string;

  @Column({ length: 255, nullable: true })
  operation_license: string;

  @Column({ type: 'text', nullable: true })
  physical_address: string;

  @Column({ type: 'json', nullable: true })
  social_media: any;

  @Column({ type: 'text', nullable: true })
  service_description: string;

  @Column({ length: 100, nullable: true })
  city: string;

  @Column({ length: 100, nullable: true })
  province: string;

  @Column({ type: 'json', nullable: true })
  service_languages: any;

  @Column({ type: 'json', nullable: true })
  attached_documents: any;

  @Column({ length: 255, nullable: true })
  license_copy: string;

  @Column({ length: 255, nullable: true })
  logo_photo: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  info_confirmed: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  data_usage_authorized: boolean;

  @Column({ length: 255, nullable: true })
  logo: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ length: 20, nullable: true })
  tax_number: string;

  @Column({ type: 'text', nullable: true })
  terms_conditions: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_verified: boolean;

  @Column({ type: 'enum', enum: ProviderStatus, default: ProviderStatus.PENDING })
  status: ProviderStatus;

  @Column({ type: 'timestamp', nullable: true })
  verification_date: Date;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'text', nullable: true })
  admin_notes: string;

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

  @ManyToOne('User')
  @JoinColumn({ name: 'owner_user_id' })
  owner: User;

  @OneToMany('Produtos', (produto: Produtos) => produto.provider)
  produtos: Produtos[];

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'deleted_by' })
  deleter: User;
}
