import { ApiProperty } from '@nestjs/swagger';

export class ProviderMapResponseDto {
  @ApiProperty({
    description: 'ID do provedor',
    example: 1
  })
  id: number;

  @ApiProperty({
    description: 'Nome da empresa',
    example: 'Turismo Moçambique'
  })
  company_name: string;

  @ApiProperty({
    description: 'Tipo do provedor',
    example: 'hotel'
  })
  type: string;

  @ApiProperty({
    description: 'Latitude',
    example: -25.9692
  })
  latitude: number;

  @ApiProperty({
    description: 'Longitude',
    example: 32.5732
  })
  longitude: number;

  @ApiProperty({
    description: 'Endereço',
    example: 'Rua da Praia, 123',
    nullable: true
  })
  address: string | null;

  @ApiProperty({
    description: 'Cidade',
    example: 'Maputo',
    nullable: true
  })
  city: string | null;

  @ApiProperty({
    description: 'Distrito',
    example: 'Ilha de Moçambique',
    nullable: true
  })
  district: string | null;

  @ApiProperty({
    description: 'Se está ativo',
    example: true
  })
  is_active: boolean;

  @ApiProperty({
    description: 'Se está aprovado',
    example: true
  })
  is_approved: boolean;

  @ApiProperty({
    description: 'Data de criação',
    example: '2024-01-15T10:30:00Z'
  })
  created_at: Date;
}
