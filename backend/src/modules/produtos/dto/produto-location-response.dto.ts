import { ApiProperty } from '@nestjs/swagger';
import { ProdutoType } from '../../../entities/produto.entity';
import { MediaType } from '../../../entities/media.entity';

class MediaDto {
  @ApiProperty({ description: 'ID da mídia' })
  id: number;

  @ApiProperty({ description: 'Tipo da mídia', enum: MediaType })
  media_type: MediaType;

  @ApiProperty({ description: 'Caminho do arquivo' })
  file_path: string;

  @ApiProperty({ description: 'Nome do arquivo' })
  file_name: string;

  @ApiProperty({ description: 'Se é a imagem principal' })
  is_primary: number;

  @ApiProperty({ description: 'Legenda da imagem', nullable: true })
  caption: string;

  @ApiProperty({
    description: 'Texto alternativo para acessibilidade',
    nullable: true,
  })
  alt_text: string;

  @ApiProperty({ description: 'Ordem de exibição' })
  display_order: number;

  @ApiProperty({ description: 'Tipo MIME do arquivo', nullable: true })
  mime_type: string;
}

class CategoryDto {
  @ApiProperty({ description: 'ID da categoria' })
  id: number;

  @ApiProperty({ description: 'Nome da categoria' })
  name: string;

  @ApiProperty({ description: 'Descrição da categoria', nullable: true })
  description: string;

  @ApiProperty({ description: 'Ícone da categoria', nullable: true })
  icon: string;
}

class SubcategoryDto {
  @ApiProperty({ description: 'ID da subcategoria' })
  id: number;

  @ApiProperty({ description: 'Nome da subcategoria' })
  name: string;

  @ApiProperty({ description: 'Descrição da subcategoria', nullable: true })
  description: string;

  @ApiProperty({ description: 'Ícone da subcategoria', nullable: true })
  icon: string;
}

class ProviderDto {
  @ApiProperty({ description: 'ID do provider' })
  id: number;

  @ApiProperty({ description: 'Nome da empresa' })
  company_name: string;

  @ApiProperty({ description: 'Descrição da empresa', nullable: true })
  description: string;

  @ApiProperty({ description: 'Logo da empresa', nullable: true })
  logo: string;

  @ApiProperty({ description: 'Se o provider é verificado' })
  is_verified: boolean;
}

class LocationDto {
  @ApiProperty({ description: 'Nome do país', nullable: true })
  country: string | null;

  @ApiProperty({ description: 'Nome da província', nullable: true })
  province: string | null;

  @ApiProperty({ description: 'Nome do distrito', nullable: true })
  district: string | null;

  @ApiProperty({ description: 'Nome da cidade', nullable: true })
  city: string | null;
}

export class ProdutoLocationResponseDto {
  @ApiProperty({ description: 'ID do produto' })
  id: number;

  @ApiProperty({ description: 'Nome do produto' })
  name: string;

  @ApiProperty({ description: 'Slug do produto' })
  slug: string;

  @ApiProperty({ description: 'Descrição completa do produto' })
  description: string;

  @ApiProperty({ description: 'Descrição curta do produto', nullable: true })
  short_description: string;

  @ApiProperty({ description: 'Endereço do produto', nullable: true })
  address: string;

  @ApiProperty({ description: 'Latitude da localização', nullable: true })
  latitude: number;

  @ApiProperty({ description: 'Longitude da localização', nullable: true })
  longitude: number;

  @ApiProperty({ description: 'Preço médio', nullable: true })
  average_price: number;

  @ApiProperty({ description: 'Duração média em minutos', nullable: true })
  average_duration: number;

  @ApiProperty({ description: 'Idade mínima recomendada', nullable: true })
  min_age: number;

  @ApiProperty({ description: 'Capacidade máxima por sessão', nullable: true })
  max_capacity: number;

  @ApiProperty({ description: 'Comodidades disponíveis', nullable: true })
  amenities: any;

  @ApiProperty({ description: 'Tipo do produto', enum: ProdutoType })
  type: ProdutoType;

  @ApiProperty({ description: 'Se o produto é destacado' })
  is_featured: boolean;

  @ApiProperty({ description: 'URL do Booking.com', nullable: true })
  booking_url: string | null;

  @ApiProperty({ description: 'Política de cancelamento', nullable: true })
  cancellation_policy: any;

  @ApiProperty({ description: 'Categoria do produto', type: CategoryDto })
  category: CategoryDto;

  @ApiProperty({ description: 'Subcategoria do produto', type: SubcategoryDto, nullable: true })
  subcategory: SubcategoryDto | null;

  @ApiProperty({ description: 'Provider do produto', type: ProviderDto })
  provider: ProviderDto;

  @ApiProperty({ description: 'Localização do produto', type: LocationDto })
  location: LocationDto;

  @ApiProperty({
    description: 'Imagens e mídia do produto',
    type: [MediaDto],
    isArray: true,
  })
  media: MediaDto[];

  @ApiProperty({
    description: 'URL da imagem principal do produto',
    nullable: true,
  })
  primary_image: string | null;

  @ApiProperty({ description: 'Data de criação' })
  created_at: Date;

  @ApiProperty({ description: 'Data de início da disponibilidade', example: '2025-01-01', required: false })
  start_date?: Date;

  @ApiProperty({ description: 'Data de fim da disponibilidade', example: '2025-12-31', required: false })
  end_date?: Date;

  @ApiProperty({ description: 'Hora de início', example: '08:00:00', required: false })
  start_time?: string;

  @ApiProperty({ description: 'Hora de fim', example: '18:00:00', required: false })
  end_time?: string;

  @ApiProperty({ description: 'Dias da semana (1-7 separados por vírgula)', example: '1,2,3,4,5', required: false })
  week_days?: string;

  @ApiProperty({ description: 'Capacidade máxima disponível', example: 50, required: false })
  capacity?: number;

  @ApiProperty({ description: 'Preço base', example: 1000.00, required: false })
  price?: number;

  @ApiProperty({ description: 'Se requer pagamento obrigatório', example: true })
  requires_payment: boolean;

  @ApiProperty({ description: 'Se requer pré-reserva', example: true })
  requires_reservation: boolean;

  @ApiProperty({ description: 'Se precisa de check-in/check-out', example: false })
  requires_checkin: boolean;

  @ApiProperty({ description: 'Número de visualizações do produto', example: 150 })
  views: number;

}
