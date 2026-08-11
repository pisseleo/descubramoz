import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';

@Entity('product_view_stats')
@Unique('UQ_PRODUTO_VIEW_STATS_PRODUTO_DATE', ['produto_id', 'view_date'])
@Index(['view_date'])
@Index(['produto_id'])
@Index(['provider_id'])
export class ProdutoViewStat {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  produto_id: number;

  @Column()
  provider_id: number;

  @Column({ type: 'date' })
  view_date: Date;

  @Column({ type: 'int', default: 0 })
  view_count: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
