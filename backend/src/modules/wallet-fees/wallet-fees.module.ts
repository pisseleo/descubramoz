import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletFeeSetting } from '../../entities/wallet-fee-setting.entity';
import { WalletFeesController } from './wallet-fees.controller';
import { WalletFeesService } from './wallet-fees.service';

@Module({
  imports: [TypeOrmModule.forFeature([WalletFeeSetting])],
  controllers: [WalletFeesController],
  providers: [WalletFeesService],
  exports: [WalletFeesService],
})
export class WalletFeesModule {}

