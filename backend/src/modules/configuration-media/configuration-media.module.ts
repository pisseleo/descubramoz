import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigurationMediaController } from './configuration-media.controller';
import { ConfigurationMediaService } from './configuration-media.service';
import { ConfigurationMedia } from '../../entities/configuration-media.entity';
import { Configuration } from '../../entities/configuration.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ConfigurationMedia, Configuration])],
  controllers: [ConfigurationMediaController],
  providers: [ConfigurationMediaService],
  exports: [ConfigurationMediaService],
})
export class ConfigurationMediaModule {}

