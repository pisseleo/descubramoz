import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { ProvidersService } from './providers.service';
import { ProvidersController } from './providers.controller';
import { Provider } from '../../entities/provider.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { Role } from '../../entities/role.entity';
import { Produtos } from '../../entities/produto.entity';
import { Review } from '../../entities/review.entity';
import { Booking } from '../../entities/booking.entity';
import { Favorite } from '../../entities/favorite.entity';
import { AccountAccessRequest } from '../../entities/account-access-request.entity';
import { User } from '../../entities/user.entity';
import { ProviderRequest } from '../../entities/provider-request.entity';
import { AuthModule } from '../auth/auth.module';
import { ProviderRolesGuard } from '../auth/guards/provider-roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Provider, ProviderUser, Role, Produtos, Review, Booking, Favorite, AccountAccessRequest, User, ProviderRequest]), 
    AuthModule,
    PassportModule.register({ defaultStrategy: 'jwt' })
  ],
  controllers: [ProvidersController],
  providers: [ProvidersService, ProviderRolesGuard],
  exports: [ProvidersService],
})
export class ProvidersModule {}