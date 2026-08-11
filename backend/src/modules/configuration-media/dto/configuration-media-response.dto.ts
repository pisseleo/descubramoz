import { ApiProperty } from '@nestjs/swagger';

export class ConfigurationMediaResponseDto {
  @ApiProperty({ description: 'ID do registro', example: 1 })
  id: number;

  @ApiProperty({
    description: 'ID da configuração',
    example: 1,
  })
  configuration_type_id: number;

  @ApiProperty({
    description: 'Caminho da mídia',
    example: 'uploads/configs/images/logo-1234567890.png',
  })
  media_path: string;

  @ApiProperty({
    description: 'Data de criação',
    example: '2025-11-21T10:00:00.000Z',
  })
  created_at: Date;

  @ApiProperty({
    description: 'Data de atualização',
    example: '2025-11-21T10:00:00.000Z',
  })
  updated_at: Date;
}

