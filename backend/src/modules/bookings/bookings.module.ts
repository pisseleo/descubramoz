import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { Booking } from '../../entities/booking.entity';
import { Produtos } from '../../entities/produto.entity';
import { User } from '../../entities/user.entity';
import { PaymentModule } from '../payments/payment.module';
import { MetricsModule } from '../metrics/metrics.module';
import { ActivityLogModule } from '../../activity-log/activity-log.module';
import { Provider } from '../../entities/provider.entity';
import { Notification } from '../../entities/notification.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Booking, Produtos, User, Provider, Notification, ProviderUser]),
    PaymentModule,
    MetricsModule,
    ActivityLogModule,
    AuthModule,
  ],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}

