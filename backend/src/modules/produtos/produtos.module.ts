import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProdutosController } from './produtos.controller';
import { ProdutosService } from './produtos.service';
import { Produtos } from '../../entities/produto.entity';
import { Category } from '../../entities/category.entity';
import { Subcategory } from '../../entities/subcategory.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { Media } from '../../entities/media.entity';
import { Review } from '../../entities/review.entity';
import { Booking } from '../../entities/booking.entity';
import { Favorite } from '../../entities/favorite.entity';
import { ProdutoViewStat } from '../../entities/produto-view-stat.entity';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Produtos, Category, Subcategory, ProviderUser, Media, Review, Booking, Favorite, ProdutoViewStat]),
    MetricsModule,
  ],
  controllers: [ProdutosController],
  providers: [ProdutosService],
  exports: [ProdutosService],
})
export class ProdutosModule {}
