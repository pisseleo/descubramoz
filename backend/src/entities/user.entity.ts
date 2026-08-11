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
import { OneToMany } from 'typeorm';
import { Booking } from './booking.entity';
import { Review } from './review.entity';
import { ReviewResponse } from './review-response.entity';
import { SaveForLater } from './save-for-later.entity';
import { Favorite } from './favorite.entity';
import { Notification } from './notification.entity';
import { Role } from './role.entity';
import { ActivityLog } from './activity-log.entity';
import { Country } from './country.entity';
import { Province } from './province.entity';
import { District } from './district.entity';

export enum UserType {
  TOURIST = 'tourist',
  PROVIDER = 'provider',
  CONTENT_MANAGER = 'content_manager',
  ADMIN = 'admin',
  SUPERADMIN = 'superadmin',
}

export enum PreferredLanguage {
  PT = 'pt',
  EN = 'en',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  name: string;

  @Column({ length: 150, nullable: true })
  last_name: string;

  @Column({ length: 150, unique: true })
  email: string;

  @Column({ length: 255, nullable: true })
  password: string;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ length: 255, nullable: true })
  avatar: string;

  @Column({
    type: 'enum',
    enum: PreferredLanguage,
    default: PreferredLanguage.PT,
  })
  preferred_language: PreferredLanguage;

  @Column({ type: 'enum', enum: UserType })
  user_type: UserType;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  email_verified: boolean;

  @Column({ length: 50, nullable: true })
  google_id: string;

  @Column({ length: 50, nullable: true })
  facebook_id: string;

  @Column({ type: 'timestamp', nullable: true })
  last_login: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reset_password_token: string;

  @Column({ type: 'timestamp', nullable: true })
  reset_password_expires: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  refresh_token: string | null;

  @Column({ length: 100, nullable: true })
  nationality: string;

  @Column({ nullable: true })
  country_id: number;

  @Column({ nullable: true })
  province_id: number;

  @Column({ nullable: true })
  district_id: number;

  @Column({ length: 255, nullable: true })
  document_id: string;

  @Column({ length: 255, nullable: true })
  document_type: string;

  @Column({ length: 255, nullable: true })
  address: string;

  @Column({ length: 50, nullable: true })
  nuit: string;

  @Column({ length: 100, nullable: true })
  type: string;

  @Column({ type: 'json', nullable: true })
  tourist_interests: any;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  terms_accepted: boolean;

  @Column({ nullable: true })
  role_id: number | null;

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

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'deleted_by' })
  deleter: User;

  @ManyToOne(() => Role, { nullable: true })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @ManyToOne(() => Country, { nullable: true })
  @JoinColumn({ name: 'country_id' })
  country: Country;

  @ManyToOne(() => Province, { nullable: true })
  @JoinColumn({ name: 'province_id' })
  province: Province;

  @ManyToOne(() => District, { nullable: true })
  @JoinColumn({ name: 'district_id' })
  district: District;

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Booking[];

  @OneToMany(() => Review, (review) => review.user)
  reviews: Review[];

  @OneToMany(() => ReviewResponse, (response) => response.user)
  reviewResponses: ReviewResponse[];

  @OneToMany(() => SaveForLater, (saved) => saved.user)
  savedAttractions: SaveForLater[];

  @OneToMany(() => Favorite, (favorite) => favorite.user)
  favorites: Favorite[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications: Notification[];

  @OneToMany(() => ActivityLog, (activityLog) => activityLog.user)
  activityLogs: ActivityLog[];
}
