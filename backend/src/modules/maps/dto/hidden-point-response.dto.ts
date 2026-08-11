import { ApiProperty } from '@nestjs/swagger';
import { HiddenPointType, HiddenPointReason } from '../../../entities/hidden-point.entity';

export class HiddenPointResponseDto {
  @ApiProperty({
    description: 'ID do ponto oculto',
    example: 1
  })
  id: number;

  @ApiProperty({
    description: 'Tipo do ponto oculto',
    enum: HiddenPointType,
    example: HiddenPointType.PROVIDER
  })
  type: HiddenPointType;

  @ApiProperty({
    description: 'Nome do ponto oculto',
    example: 'Hotel Exemplo'
  })
  name: string;

  @ApiProperty({
    description: 'Descrição do ponto oculto',
    example: 'Hotel que foi fechado temporariamente',
    nullable: true
  })
  description: string | null;

  @ApiProperty({
    description: 'Latitude do ponto',
    example: -25.9692
  })
  latitude: number;

  @ApiProperty({
    description: 'Longitude do ponto',
    example: 32.5732
  })
  longitude: number;

  @ApiProperty({
    description: 'Motivo para ocultar o ponto',
    enum: HiddenPointReason,
    example: HiddenPointReason.CLOSED
  })
  reason: HiddenPointReason;

  @ApiProperty({
    description: 'Notas adicionais sobre o ponto oculto',
    example: 'Fechado para reforma até março de 2024',
    nullable: true
  })
  notes: string | null;

  @ApiProperty({
    description: 'ID do provedor original (se aplicável)',
    example: 123,
    nullable: true
  })
  original_provider_id: number | null;

  @ApiProperty({
    description: 'ID do produto original (se aplicável)',
    example: 456,
    nullable: true
  })
  original_produto_id: number | null;

  @ApiProperty({
    description: 'Dados adicionais em formato JSON',
    example: { address: 'Rua Exemplo, 123' },
    nullable: true
  })
  metadata: any;

  @ApiProperty({
    description: 'Se o ponto oculto está ativo',
    example: true
  })
  is_active: boolean;

  @ApiProperty({
    description: 'Data de criação',
    example: '2024-01-15T10:30:00Z'
  })
  created_at: Date;

  @ApiProperty({
    description: 'Data da última atualização',
    example: '2024-01-15T10:30:00Z'
  })
  updated_at: Date;
}
