import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './modules/health/health.module';
import { ProdutosModule } from './modules/produtos/produtos.module';
import configuration from './config/configuration';
import { validationSchema } from './config/validation-schema';
import { CountriesModule } from './modules/countries/countries.module';
import { ProvincesModule } from './modules/provinces/provinces.module';
import { DistrictsModule } from './modules/districts/districts.module';
import { CitiesModule } from './modules/cities/cities.module';
import { UsersModule } from './modules/users/users.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { RolesModule } from './modules/roles/roles.module';
import { ProvidersModule } from './modules/providers/providers.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { MediaModule } from './modules/media/media.module';
import { AuthModule } from './modules/auth/auth.module';
import { PaymentModule } from './modules/payments/payment.module';
import { ProviderRequestsModule } from './modules/provider-requests/provider-requests.module';
import { MapsModule } from './modules/maps/maps.module';
import { SubcategoriesModule } from './modules/subcategories/subcategories.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { ConfigurationsModule } from './modules/configurations/configurations.module';
import { ConfigurationMediaModule } from './modules/configuration-media/configuration-media.module';
import { MulterModule } from '@nestjs/platform-express';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { MessagesModule } from './modules/messages/messages.module';

@Module({
  imports: [
    MulterModule.register({
      dest: join(process.cwd(), 'uploads'),
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB
        fieldSize: 50 * 1024 * 1024, // 50MB para campos
      },
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.database'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: false,
        logging: configService.get('database.logging'),
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        migrationsTableName: 'migrations',
        migrationsRun: true,
        extra: {
          timezone: 'Z', // Força UTC no banco de dados
        },
        dateStrings: false, // Retorna Date objects ao invés de strings
      }),
      inject: [ConfigService],
    }),
    HealthModule,
    ProdutosModule,
    CountriesModule,
    ProvincesModule,
    DistrictsModule,
    CitiesModule,
    UsersModule,
    PermissionsModule,
    RolesModule,
    ProvidersModule,
    CategoriesModule,
    BookingsModule,
    ReviewsModule,
    MediaModule,
    AuthModule,
    PaymentModule,
    ProviderRequestsModule,
    MapsModule,
    SubcategoriesModule,
    MetricsModule,
    ConfigurationsModule,
    ConfigurationMediaModule,
    ActivityLogModule,
    AnalyticsModule,
    MessagesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
