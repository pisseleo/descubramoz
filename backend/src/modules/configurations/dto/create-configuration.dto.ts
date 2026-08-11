import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateConfigurationDto {
  @ApiProperty({
    description: 'Tipo/chave da configuração (ex: site_title, maintenance_mode, max_upload_size)',
    example: 'site_title',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  configuration_type: string;

  @ApiProperty({
    description: 'Valor da configuração',
    example: 'BIST - Plataforma de Turismo',
    required: false,
  })
  @IsString()
  @IsOptional()
  value?: string;
}

