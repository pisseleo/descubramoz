import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentService } from './payment.service';
import { MpesaProvider } from './providers/mpesa.provider';
import { EMolaProvider } from './providers/emola.provider';
import { Payment } from '../../entities/payment.entity';
import { IntegrationLog } from '../../entities/integration-log.entity';
import { ActivityLogModule } from '../../activity-log/activity-log.module';
import { Booking } from '../../entities/booking.entity';
import { Provider } from '../../entities/provider.entity';
import { Notification } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { AuthModule } from '../auth/auth.module';
import { PaymentController } from './payment.controller';
import { WalletFeesModule } from '../wallet-fees/wallet-fees.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, IntegrationLog, Booking, Provider, Notification, User]),
    ActivityLogModule,
    AuthModule,
    WalletFeesModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, MpesaProvider, EMolaProvider],
  exports: [PaymentService],
})
export class PaymentModule {}
