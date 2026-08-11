import { ApiProperty } from '@nestjs/swagger';

export class ProviderPublicInfoDto {
  @ApiProperty({ description: 'ID do provider', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome da empresa', example: 'Turismo Moçambique Lda' })
  company_name: string;

  @ApiProperty({ description: 'Descrição da empresa', example: 'Empresa especializada em turismo...', nullable: true })
  description: string | null;

  @ApiProperty({ description: 'Telefone da empresa', example: '+258123456789', nullable: true })
  company_phone: string | null;

  @ApiProperty({ description: 'Email da empresa', example: 'info@turismo.mz', nullable: true })
  company_email: string | null;

  @ApiProperty({ description: 'Website da empresa', example: 'https://turismo.mz', nullable: true })
  website: string | null;

  @ApiProperty({ description: 'Logo da empresa', example: 'logo.jpg', nullable: true })
  logo: string | null;

  @ApiProperty({ description: 'Endereço da empresa', example: 'Av. Julius Nyerere, Maputo', nullable: true })
  address: string | null;

  @ApiProperty({ description: 'Latitude', example: -25.9692, nullable: true })
  latitude: number | null;

  @ApiProperty({ description: 'Longitude', example: 32.5732, nullable: true })
  longitude: number | null;

  @ApiProperty({ description: 'Se o provider está verificado', example: true })
  is_verified: boolean;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-10T14:20:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Estatísticas públicas' })
  stats: {
    total_produtos: number;
    total_reviews: number;
    average_rating: number;
  };

  @ApiProperty({ description: 'Produtos em destaque' })
  featured_products: Array<{
    id: number;
    name: string;
    slug: string;
    short_description: string | null;
    average_price: number | null;
    primary_image: string | null;
    average_rating: number;
    total_reviews: number;
  }>;
}
