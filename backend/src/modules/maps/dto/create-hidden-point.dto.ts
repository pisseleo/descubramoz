import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, IsNumber, IsOptional, IsBoolean } from 'class-validator';
import { HiddenPointType, HiddenPointReason } from '../../../entities/hidden-point.entity';

export class CreateHiddenPointDto {
  @ApiProperty({
    description: 'Tipo do ponto oculto',
    enum: HiddenPointType,
    example: HiddenPointType.PROVIDER
  })
  @IsEnum(HiddenPointType)
  type: HiddenPointType;

  @ApiProperty({
    description: 'Nome do ponto oculto',
    example: 'Hotel Exemplo'
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Descrição do ponto oculto',
    example: 'Hotel que foi fechado temporariamente',
    required: false
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Latitude do ponto',
    example: -25.9692
  })
  @IsNumber()
  latitude: number;

  @ApiProperty({
    description: 'Longitude do ponto',
    example: 32.5732
  })
  @IsNumber()
  longitude: number;

  @ApiProperty({
    description: 'Motivo para ocultar o ponto',
    enum: HiddenPointReason,
    example: HiddenPointReason.CLOSED
  })
  @IsEnum(HiddenPointReason)
  reason: HiddenPointReason;

  @ApiProperty({
    description: 'Notas adicionais sobre o ponto oculto',
    example: 'Fechado para reforma até março de 2024',
    required: false
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'ID do provedor original (se aplicável)',
    example: 123,
    required: false
  })
  @IsOptional()
  @IsNumber()
  original_provider_id?: number;

  @ApiProperty({
    description: 'ID do produto original (se aplicável)',
    example: 456,
    required: false
  })
  @IsOptional()
  @IsNumber()
  original_produto_id?: number;

  @ApiProperty({
    description: 'Dados adicionais em formato JSON',
    example: { address: 'Rua Exemplo, 123' },
    required: false
  })
  @IsOptional()
  metadata?: any;

  @ApiProperty({
    description: 'Se o ponto oculto está ativo',
    example: true,
    default: true
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
