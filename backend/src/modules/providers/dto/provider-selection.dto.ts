import { ApiProperty } from '@nestjs/swagger';

export class ProviderSelectionDto {
  @ApiProperty({ description: 'ID do provider', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome da empresa', example: 'Turismo Moçambique Lda' })
  company_name: string;

  @ApiProperty({ description: 'ID do usuário proprietário', example: 1 })
  owner_user_id: number;

  @ApiProperty({ description: 'Nome do usuário proprietário', example: 'João Silva' })
  owner_name: string;

  @ApiProperty({ description: 'Email do usuário proprietário', example: 'joao@example.com' })
  owner_email: string;

  @ApiProperty({ description: 'Status de verificação', example: true })
  is_verified: boolean;

  @ApiProperty({ description: 'Endereço da empresa', example: 'Av. Julius Nyerere, Maputo' })
  address?: string;

  @ApiProperty({ description: 'Telefone da empresa', example: '+258123456789' })
  company_phone?: string;

  @ApiProperty({ description: 'Email da empresa', example: 'info@turismo.mz' })
  company_email?: string;
}

export class ProviderSelectionFilterDto {
  @ApiProperty({ 
    description: 'Termo de pesquisa (nome da empresa, nome do usuário ou email)', 
    example: 'turismo',
    required: false 
  })
  search?: string;

  @ApiProperty({ 
    description: 'Número da página', 
    example: 1,
    required: false 
  })
  page?: number;

  @ApiProperty({ 
    description: 'Resultados por página', 
    example: 10,
    required: false 
  })
  limit?: number;

  @ApiProperty({ 
    description: 'Filtrar apenas providers verificados', 
    example: true,
    required: false 
  })
  is_verified?: boolean;
}
