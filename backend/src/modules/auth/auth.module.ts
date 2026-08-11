import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthController } from './auth.controller';
import { AccessRequestsController } from './access-requests.controller';
import { AdminManagementController } from './admin-management.controller';
import { AuthService } from './auth.service';
import { AccessRequestsService } from './access-requests.service';
import { EmailService } from './email.service';
import { User } from '../../entities/user.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { AccountAccessRequest } from '../../entities/account-access-request.entity';
import { Provider } from '../../entities/provider.entity';
import { ActivityLogModule } from '../../activity-log/activity-log.module';
import { AuthLog } from '../../entities/auth-log.entity';
import { Notification } from '../../entities/notification.entity';
import { ConfigurationsModule } from '../configurations/configurations.module';

import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { FacebookStrategy } from './strategies/facebook.strategy';
import { RolesGuard } from './guards/roles.guard';
import { ProviderRolesGuard } from './guards/provider-roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, ProviderUser, RolePermission, AccountAccessRequest, Provider, AuthLog, Notification]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        return {
          secret: configService.get<string>('jwt.secret'),
          signOptions: {
            expiresIn: configService.get<string>('jwt.expiresIn'),
          },
        };
      },
      inject: [ConfigService],
    }),
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 3,
      },
      {
        name: 'medium',
        ttl: 10000,
        limit: 20,
      },
      {
        name: 'long',
        ttl: 60000,
        limit: 100,
      },
    ]),
    ActivityLogModule,
    ConfigurationsModule,
  ],
  controllers: [AuthController, AccessRequestsController, AdminManagementController],
  providers: [
    AuthService,
    AccessRequestsService,
    EmailService,
    LocalStrategy,
    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    FacebookStrategy,
    RolesGuard,
    ProviderRolesGuard,
  ],
  exports: [AuthService, AccessRequestsService, EmailService, JwtModule, PassportModule],
})
export class AuthModule {}
