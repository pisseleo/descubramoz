import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateAvailabilityDto {
  @ApiProperty({ description: 'Habilitar (true) ou desabilitar (false) o produto' })
  @IsBoolean()
  is_available: boolean;
}