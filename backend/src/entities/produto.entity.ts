import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import type { Provider } from './provider.entity';
import type { Category } from './category.entity';
import type { Subcategory } from './subcategory.entity';
import type { City } from './city.entity';
import type { District } from './district.entity';
import type { User } from './user.entity';
import type { Media } from './media.entity';
import type { Booking } from './booking.entity';
import type { Review } from './review.entity';
import type { SaveForLater } from './save-for-later.entity';
import type { Favorite } from './favorite.entity';

export enum ProdutoType {
  SERVICO = 'servico',
  ATRACAO = 'atracao',
}

@Entity('products')
export class Produtos {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  provider_id: number;

  @Column()
  category_id: number;

  @Column({ nullable: true })
  subcategory_id: number;

  @Column({ nullable: true })
  city_id: number;

  @Column({ nullable: true })
  district_id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 120, unique: true })
  slug: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 255, nullable: true })
  short_description: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  average_price: number;

  @Column({ nullable: true })
  average_duration: number;

  @Column({ nullable: true })
  min_age: number;

  @Column({ nullable: true })
  max_capacity: number;

  @Column({ type: 'json', nullable: true })
  amenities: any;

  @Column({ type: 'text', nullable: true })
  requirements: string;

  @Column({ type: 'enum', enum: ProdutoType, default: ProdutoType.ATRACAO })
  type: ProdutoType;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_available: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_featured: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_approved: boolean;

  @Column({ type: 'timestamp', nullable: true })
  approval_date: Date;

  @Column({ nullable: true })
  approved_by: number;

  @Column({ type: 'text', nullable: true })
  rejection_reason: string;

  @Column({ length: 500, nullable: true })
  booking_url: string;

  @Column({ type: 'json', nullable: true })
  cancellation_policy: any;

  /** -------- CAMPOS DE DISPONIBILIDADE -------- **/
  @Column({ type: 'date', nullable: true })
  start_date: Date;

  @Column({ type: 'date', nullable: true })
  end_date: Date;

  @Column({ type: 'time', nullable: true })
  start_time: string;

  @Column({ type: 'time', nullable: true })
  end_time: string;

  @Column({
    length: 20,
    nullable: true,
    comment: 'Dias da semana (1-7) separados por vírgula',
  })
  week_days: string;

  @Column({ nullable: true })
  capacity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price: number;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  requires_payment: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0, comment: 'Se o produto requer pré-reserva' })
  requires_reservation: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0, comment: 'Se o produto precisa de check-in/check-out' })
  requires_checkin: boolean;
  /** ------------------------------------------ **/

  @Column({ type: 'int', default: 0 })
  views: number;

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

  @ManyToOne('Provider', (provider: Provider) => provider.produtos)
  @JoinColumn({ name: 'provider_id' })
  provider: Provider;

  @ManyToOne('Category', (category: Category) => category.produtos)
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @ManyToOne('Subcategory', (subcategory: Subcategory) => subcategory.produtos, { nullable: true })
  @JoinColumn({ name: 'subcategory_id' })
  subcategory: Subcategory;

  @ManyToOne('City', (city: City) => city.produtos, { nullable: true })
  @JoinColumn({ name: 'city_id' })
  city: City;

  @ManyToOne('District', (district: District) => district.produtos)
  @JoinColumn({ name: 'district_id' })
  district: District;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'approved_by' })
  approver: User;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @ManyToOne('User', { nullable: true })
  @JoinColumn({ name: 'deleted_by' })
  deleter: User;

  @OneToMany('Media', (media: Media) => media.produto)
  media: Media[];

  @OneToMany('Booking', (booking: Booking) => booking.produto)
  bookings: Booking[];

  @OneToMany('Review', (review: Review) => review.produto)
  reviews: Review[];

  @OneToMany('SaveForLater', (saved: SaveForLater) => saved.produto)
  savedByUsers: SaveForLater[];

  @OneToMany('Favorite', (favorite: Favorite) => favorite.produto)
  favorites: Favorite[];
}
