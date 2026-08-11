import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';
import { Configuration } from './configuration.entity';

@Entity('configuration_media')
export class ConfigurationMedia {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  configuration_type_id: number;

  @Column({ length: 500 })
  media_path: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Configuration, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'configuration_type_id' })
  configuration: Configuration;
}

