import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class UpdateConfigurationDto {
  @ApiPropertyOptional({
    description: 'Valor da configuração',
    example: 'BIST - Plataforma de Turismo Atualizado',
  })
  @IsString()
  @IsOptional()
  value?: string;
}

