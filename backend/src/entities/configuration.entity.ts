import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('configurations')
export class Configuration {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, unique: true })
  configuration_type: string;

  @Column({ type: 'text', nullable: true })
  value: string;

  @Column({
    type: 'tinyint',
    width: 1,
    default: 1,
    comment: 'Se a configuração está ativa (1) ou desativada (0)',
  })
  enabled: boolean;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ nullable: true })
  updated_by: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;
}
