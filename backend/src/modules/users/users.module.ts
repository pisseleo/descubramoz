import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from '../../entities/user.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { Provider } from '../../entities/provider.entity';
import { Favorite } from '../../entities/favorite.entity';
import { Produtos } from '../../entities/produto.entity';
import { Review } from '../../entities/review.entity';
import { Notification } from '../../entities/notification.entity';
import { ActivityLog } from '../../entities/activity-log.entity';
import { AuthLog } from '../../entities/auth-log.entity';
import { AuthModule } from '../auth/auth.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      ProviderUser,
      Provider,
      Favorite,
      Produtos,
      Review,
      Notification,
      ActivityLog,
      AuthLog,
    ]),
    AuthModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}