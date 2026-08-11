import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { Metric } from '../../entities/metric.entity';
import { Booking } from '../../entities/booking.entity';
import { Review } from '../../entities/review.entity';
import { Produtos } from '../../entities/produto.entity';
import { Provider } from '../../entities/provider.entity';
import { User } from '../../entities/user.entity';
import { ProviderCommission } from '../../entities/provider-commission.entity';
import { Session } from '../../entities/session.entity';
import { Country } from '../../entities/country.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Metric,
      Booking,
      Review,
      Produtos,
      Provider,
      User,
      ProviderCommission,
      Session,
      Country,
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}

