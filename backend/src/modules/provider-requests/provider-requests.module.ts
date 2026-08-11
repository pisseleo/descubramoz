import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProviderRequestsService } from './provider-requests.service';
import { ProviderRequestsController } from './provider-requests.controller';
import { ProviderRequest } from '../../entities/provider-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProviderRequest])],
  controllers: [ProviderRequestsController],
  providers: [ProviderRequestsService],
  exports: [ProviderRequestsService],
})
export class ProviderRequestsModule {}