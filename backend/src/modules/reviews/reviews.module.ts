import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { Review } from '../../entities/review.entity';
import { Produtos } from '../../entities/produto.entity';
import { MetricsModule } from '../metrics/metrics.module';
import { ActivityLogModule } from '../../activity-log/activity-log.module';
import { Provider } from '../../entities/provider.entity';
import { Notification } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Review, Produtos, Provider, Notification, User]),
    MetricsModule,
    ActivityLogModule,
    AuthModule,
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}