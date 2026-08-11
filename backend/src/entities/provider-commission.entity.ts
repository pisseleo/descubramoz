import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { Provider } from './provider.entity';
import { User } from './user.entity';

@Entity('provider_commissions')
@Index(['provider_id'])
export class ProviderCommission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  provider_id: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, comment: 'Taxa de comissão em percentagem (ex: 8.00 = 8%)' })
  commission_rate: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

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

  @ManyToOne(() => Provider, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'provider_id' })
  provider: Provider;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;
}

