import { ApiProperty } from '@nestjs/swagger';

export class ConfigurationResponseDto {
  @ApiProperty({ description: 'ID da configuração', example: 1 })
  id: number;

  @ApiProperty({
    description: 'Tipo/chave da configuração',
    example: 'site_title',
  })
  configuration_type: string;

  @ApiProperty({
    description: 'Valor da configuração',
    example: 'BIST - Plataforma de Turismo',
    nullable: true,
  })
  value: string | null;

  @ApiProperty({
    description: 'Se a configuração está ativa',
    example: true,
  })
  enabled: boolean;

  @ApiProperty({
    description: 'Data da última atualização',
    example: '2025-11-19T10:00:00.000Z',
  })
  updated_at: Date;

  @ApiProperty({
    description: 'ID do usuário que atualizou',
    example: 1,
    nullable: true,
  })
  updated_by: number | null;
}

