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
import { User } from './user.entity';
import { Produtos } from './produto.entity';
import { Booking } from './booking.entity';
import { ReviewResponse } from './review-response.entity';

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  id: number;
  
  @Column({ default: false }) // <-- esta linha deve existir!
  moderated_by_admin: boolean;

  @Column()
  user_id: number;

  @Column()
  produto_id: number;

  @Column({ nullable: true })
  booking_id: number;

  @Column()
  rating: number;

  @Column({ length: 100, nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @Column({ type: 'text', nullable: true })
  pros: string;

  @Column({ type: 'text', nullable: true })
  cons: string;

  @Column({ type: 'date', nullable: true })
  visited_date: Date;

  @Column({
    type: 'tinyint',
    width: 1,
    default: 0,
    comment: 'Verificado se teve uma reserva',
  })
  is_verified: boolean;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_approved: boolean;

  @Column({ nullable: true })
  approved_by: number;

  @Column({ default: 0 })
  helpful_votes: number;

  @Column({ default: 0 })
  total_votes: number;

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

  @ManyToOne(() => User, (user) => user.reviews)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Produtos, (produto) => produto.reviews)
  @JoinColumn({ name: 'produto_id' })
  produto: Produtos;

  @ManyToOne(() => Booking, (booking) => booking.reviews, { nullable: true })
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'approved_by' })
  approver: User;

  @OneToMany(() => ReviewResponse, (response) => response.review)
  responses: ReviewResponse[];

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
