import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MapsController } from './maps.controller';
import { MapsService } from './maps.service';
import { HiddenPoint } from '../../entities/hidden-point.entity';
import { Provider } from '../../entities/provider.entity';
import { Produtos } from '../../entities/produto.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([HiddenPoint, Provider, Produtos]),
  ],
  controllers: [MapsController],
  providers: [MapsService],
  exports: [MapsService],
})
export class MapsModule {}
