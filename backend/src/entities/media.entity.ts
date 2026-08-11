import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
} from 'typeorm';
import { Produtos } from './produto.entity';
import { User } from './user.entity';

export enum MediaType {
  PHOTO = 'photo',
  VIDEO = 'video',
  DOCUMENT = 'document',
}

export enum MediaEntityType {
  PRODUTO = 'produto',
}

@Entity('media')
export class Media {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  produto_id: number;

  @Column({
    type: 'enum',
    enum: MediaEntityType,
    default: MediaEntityType.PRODUTO,
  })
  entity_type: MediaEntityType;

  @Column({ type: 'enum', enum: MediaType })
  media_type: MediaType;

  @Column({ length: 255 })
  file_path: string;

  @Column({ length: 255 })
  file_name: string;

  @Column({ nullable: true })
  file_size: number;

  @Column({ length: 100, nullable: true })
  mime_type: string;

  @Column({ nullable: true, width: 1, default: 0 })
  is_primary: number;

  @Column({ length: 255, nullable: true })
  caption: string;

  @Column({ length: 255, nullable: true })
  alt_text: string;

  @Column({ default: 0 })
  display_order: number;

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

  @ManyToOne(() => Produtos, (produto) => produto.media, { nullable: true })
  @JoinColumn({ name: 'produto_id' })
  produto: Produtos;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'deleted_by' })
  deleter: User;
}
