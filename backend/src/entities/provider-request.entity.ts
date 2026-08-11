import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum ProviderRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity('provider_requests')
export class ProviderRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  fullName: string;

  @Column({ length: 255 })
  companyName: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ length: 20 })
  phoneNumber: string;

  @Column({
    type: 'enum',
    enum: ProviderRequestStatus,
    default: ProviderRequestStatus.PENDING,
  })
  status: ProviderRequestStatus;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  processedBy: number; // ID do admin que processou a solicitação

  @Column({ type: 'datetime', nullable: true })
  processedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}