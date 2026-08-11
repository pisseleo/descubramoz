import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Provider } from './provider.entity';

export enum RequestType {
  ADMIN_ACCESS = 'admin_access',
  SUPER_ADMIN_ACCESS = 'super_admin_access',
  PROVIDER_ACCESS = 'provider_access',
  CONTENT_MANAGER_ACCESS = 'content_manager_access',
}

export enum RequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Entity('account_access_requests')
export class AccountAccessRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: RequestType })
  request_type: RequestType;

  @Column({ type: 'enum', enum: RequestStatus, default: RequestStatus.PENDING })
  status: RequestStatus;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'text', nullable: true })
  admin_notes: string | null;

  @Column({ type: 'text', nullable: true })
  rejection_reason: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'requested_by_id' })
  requested_by: User;

  @Column()
  requested_by_id: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewed_by: User;

  @Column({ nullable: true })
  reviewed_by_id: number;

  @ManyToOne(() => Provider, { nullable: true })
  @JoinColumn({ name: 'provider_id' })
  provider: Provider;

  @Column({ nullable: true })
  provider_id: number;

  @Column({ type: 'timestamp', nullable: true })
  reviewed_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @DeleteDateColumn()
  deleted_at: Date;

  @Column({ nullable: true })
  created_by: number;

  @Column({ nullable: true })
  updated_by: number;
}
