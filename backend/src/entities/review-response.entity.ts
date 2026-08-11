import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, JoinColumn } from 'typeorm';
import { Review } from './review.entity';
import { User } from './user.entity';

@Entity('review_responses')
export class ReviewResponse {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  review_id: number;

  @Column()
  user_id: number;

  @Column({ type: 'text' })
  response: string;

  @Column({ type: 'tinyint', width: 1, default: 0, comment: 'Resposta oficial do provider' })
  is_official: boolean;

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

  @ManyToOne(() => Review, review => review.responses)
  @JoinColumn({ name: 'review_id' })
  review: Review;

  @ManyToOne(() => User, user => user.reviewResponses)
  @JoinColumn({ name: 'user_id' })
  user: User;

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