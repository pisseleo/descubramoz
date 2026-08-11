import { ApiProperty } from '@nestjs/swagger';
import { ProviderStatus } from '../../../entities/provider.entity';

export class ProviderDetailedInfoDto {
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

  @ApiProperty({ description: 'Número de contribuinte', example: '123456789', nullable: true })
  tax_number: string | null;

  @ApiProperty({ description: 'Termos e condições', example: 'Termos e condições da empresa...', nullable: true })
  terms_conditions: string | null;
  
  @ApiProperty({ description: 'Notas administrativas', example: 'Revisar documentação em 30 dias', nullable: true })
  admin_notes: string | null;

  @ApiProperty({ description: 'Se o provider está verificado', example: true })
  is_verified: boolean;

  @ApiProperty({ description: 'Status do provider', enum: ProviderStatus, example: ProviderStatus.PENDING })
  status: ProviderStatus;

  @ApiProperty({ description: 'Se o provider está ativo', example: true })
  is_active: boolean;

  @ApiProperty({ description: 'Data de verificação', example: '2024-01-15T10:30:00Z', nullable: true })
  verification_date: Date | null;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-10T14:20:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Informações do proprietário' })
  owner: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
  };

  @ApiProperty({ description: 'Estatísticas do provider' })
  stats: {
    total_produtos: number;
    produtos_publicados: number;
    produtos_pendentes: number;
    produtos_rascunho: number;
    produtos_rejeitados: number;
    total_reviews: number;
    average_rating: number;
    total_bookings: number;
    total_views: number;
    total_favorites: number;
    total_revenue: number;
  };

  @ApiProperty({ description: 'Distribuição de ratings', example: { '1': 5, '2': 10, '3': 25, '4': 60, '5': 50 } })
  rating_distribution: { [key: number]: number };

  @ApiProperty({ description: 'Produtos recentes' })
  recent_produtos: Array<{
    id: number;
    name: string;
    slug: string;
    short_description: string | null;
    average_price: number | null;
    is_approved: boolean;
    created_at: Date;
    views: number;
    favorites: number;
    bookings: number;
  }>;

  @ApiProperty({ description: 'Reviews recentes' })
  recent_reviews: Array<{
    id: number;
    rating: number;
    title: string | null;
    comment: string | null;
    created_at: Date;
    user: {
      id: number;
      name: string;
      avatar: string | null;
    };
    produto: {
      id: number;
      name: string;
      slug: string;
    };
  }>;
}
