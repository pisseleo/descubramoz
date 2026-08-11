import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum IntegrationStatus {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
}

@Entity('integration_logs')
export class IntegrationLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, comment: 'Nome do serviço integrado' })
  service_name: string;

  @Column({ length: 50, comment: 'Operação realizada' })
  operation: string;

  @Column({ type: 'json', nullable: true })
  request_data: any;

  @Column({ type: 'json', nullable: true })
  response_data: any;

  @Column({ type: 'enum', enum: IntegrationStatus })
  status: IntegrationStatus;

  @Column({ type: 'text', nullable: true })
  error_message: string;

  @CreateDateColumn()
  created_at: Date;

  @Column({ nullable: true })
  created_by: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;
}
