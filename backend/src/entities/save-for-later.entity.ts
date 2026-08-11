import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from './user.entity';
import { Produtos } from './produto.entity';

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

@Entity('save_for_later')
@Unique('unique_user_produto_list', ['user_id', 'produto_id', 'list_name'])
export class SaveForLater {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  produto_id: number;

  @Column({ length: 100, default: 'Ver Mais Tarde' })
  list_name: string;

  @Column({
    type: 'text',
    nullable: true,
    comment: 'Notas pessoais do utilizador',
  })
  notes: string;

  @Column({ type: 'enum', enum: Priority, default: Priority.MEDIUM })
  priority: Priority;

  @Column({
    type: 'tinyint',
    width: 1,
    default: 0,
    comment: 'Se já visitou a atração',
  })
  is_visited: boolean;

  @Column({ type: 'date', nullable: true, comment: 'Data da visita' })
  visited_date: Date;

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

  @ManyToOne(() => User, (user) => user.savedAttractions)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Produtos, (produto) => produto.savedByUsers)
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
