import { ApiProperty } from '@nestjs/swagger';

export class MyProductResponseDto {
  @ApiProperty({ description: 'ID do produto', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome do produto', example: 'Safari no Parque Nacional' })
  name: string;

  @ApiProperty({ description: 'Slug do produto', example: 'safari-parque-nacional' })
  slug: string;

  @ApiProperty({ description: 'Descrição curta', example: 'Safari emocionante na natureza', nullable: true })
  short_description: string | null;

  @ApiProperty({ description: 'Descrição completa', example: 'Safari emocionante na natureza selvagem...' })
  description: string;

  @ApiProperty({ description: 'Endereço', example: 'Parque Nacional da Gorongosa', nullable: true })
  address: string | null;

  @ApiProperty({ description: 'Preço médio', example: 150.00, nullable: true })
  average_price: number | null;

  @ApiProperty({ description: 'Duração média em minutos', example: 240, nullable: true })
  average_duration: number | null;

  @ApiProperty({ description: 'Tipo do produto', example: 'atracao' })
  type: string;

  @ApiProperty({ description: 'Se está disponível', example: true })
  is_available: boolean;

  @ApiProperty({ description: 'Se é destaque', example: false })
  is_featured: boolean;

  @ApiProperty({ description: 'Se foi aprovado', example: true })
  is_approved: boolean;

  @ApiProperty({ description: 'Data de aprovação', example: '2024-01-15T10:30:00Z', nullable: true })
  approval_date: Date | null;

  @ApiProperty({ description: 'Motivo da rejeição', example: 'Informações insuficientes', nullable: true })
  rejection_reason: string | null;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-10T14:20:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Data de atualização', example: '2024-01-15T10:30:00Z' })
  updated_at: Date;

  @ApiProperty({ description: 'Estatísticas do produto' })
  stats: {
    views: number;
    favorites: number;
    bookings: number;
    reviews: number;
    average_rating: number;
  };

  @ApiProperty({ description: 'Categoria do produto' })
  category: {
    id: number;
    name: string;
    slug: string;
  };

  @ApiProperty({ description: 'Subcategoria do produto', nullable: true })
  subcategory: {
    id: number;
    name: string;
  } | null;

  @ApiProperty({ description: 'Distrito', nullable: true })
  district: {
    id: number;
    name: string;
  } | null;

  @ApiProperty({ description: 'Cidade', nullable: true })
  city: {
    id: number;
    name: string;
  } | null;

  @ApiProperty({ description: 'Imagens do produto' })
  images: Array<{
    id: number;
    url: string;
    is_main: boolean;
    created_at: Date;
  }>;

  @ApiProperty({ description: 'Status do produto', example: 'published' })
  status: string;

  @ApiProperty({ description: 'Data de início da disponibilidade', example: '2025-01-01', nullable: true })
  start_date?: Date | null;

  @ApiProperty({ description: 'Data de fim da disponibilidade', example: '2025-12-31', nullable: true })
  end_date?: Date | null;

  @ApiProperty({ description: 'Hora de início', example: '08:00:00', nullable: true })
  start_time?: string | null;

  @ApiProperty({ description: 'Hora de fim', example: '18:00:00', nullable: true })
  end_time?: string | null;

  @ApiProperty({ description: 'Dias da semana (1-7 separados por vírgula)', example: '1,2,3,4,5', nullable: true })
  week_days?: string | null;

  @ApiProperty({ description: 'Capacidade máxima disponível', example: 50, nullable: true })
  capacity?: number | null;

  @ApiProperty({ description: 'Preço base', example: 1000.00, nullable: true })
  price?: number | null;

  @ApiProperty({ description: 'Se requer pagamento obrigatório', example: true })
  requires_payment: boolean;

  @ApiProperty({ description: 'Se requer pré-reserva', example: true })
  requires_reservation: boolean;

  @ApiProperty({ description: 'Se precisa de check-in/check-out', example: false })
  requires_checkin: boolean;
}
