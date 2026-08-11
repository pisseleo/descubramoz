import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Length, IsObject, IsNumber, IsBoolean, IsEnum, IsDateString, Min, Max, IsUrl, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
import { ProdutoType } from '../../../entities/produto.entity';

export class CreateProdutoDto {
  @ApiProperty({ description: 'ID do provider', example: 1 })
  @IsNumber()
  @Min(1)
  provider_id: number;

  @ApiProperty({ description: 'ID da categoria', example: 1 })
  @IsNumber()
  @Min(1)
  category_id: number;

  @ApiProperty({ description: 'ID da cidade', example: 1, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  city_id?: number;

  @ApiProperty({ description: 'ID do distrito', example: 1 })
  @IsNumber()
  @Min(1)
  district_id: number;

  @ApiProperty({ description: 'Nome do produto', example: 'Safari no Kruger' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({ description: 'Slug do produto', example: 'safari-kruger' })
  @IsString()
  @Length(2, 120)
  slug: string;

  @ApiProperty({
    description: 'Descrição completa',
    example: 'Uma experiência única no parque Kruger...',
  })
  @IsString()
  @Length(10, 5000)
  description: string;

  @ApiProperty({
    description: 'Descrição curta',
    example: 'Safari de 3 dias',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 255)
  short_description?: string;

  @ApiProperty({
    description: 'Endereço',
    example: 'Parque Kruger, Mpumalanga',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  address?: string;

  @ApiProperty({ description: 'Latitude', example: -24.9692, required: false })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiProperty({ description: 'Longitude', example: 31.5732, required: false })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiProperty({ description: 'Preço médio', example: 2500.0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  average_price?: number;

  @ApiProperty({
    description: 'Duração média em minutos',
    example: 4320,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  average_duration?: number;

  @ApiProperty({ description: 'Idade mínima', example: 12, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  min_age?: number;

  @ApiProperty({
    description: 'Capacidade máxima',
    example: 8,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  max_capacity?: number;

  @ApiProperty({
    description: 'Comodidades',
    example: '["guia", "transporte", "refeições"]',
    required: false,
  })
  @IsOptional()
  @IsObject()
  amenities?: any;

  @ApiProperty({
    description: 'Requisitos',
    example: 'Passaporte válido',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  requirements?: string;

  @ApiProperty({
    description: 'Tipo do produto',
    enum: ProdutoType,
    example: ProdutoType.ATRACAO,
  })
  @IsEnum(ProdutoType)
  type: ProdutoType;

  @ApiProperty({
    description: 'Se está disponível',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_available?: boolean;

  @ApiProperty({
    description: 'Se é destaque',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;

  @ApiProperty({
    description: 'Booking.com URL (optional)',
    example: 'https://www.booking.com/hotel/mz/example.html',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  @Length(0, 500)
  booking_url?: string;

  @ApiProperty({
    description: 'Cancellation policy',
    example: {
      free_cancellation_hours: 24,
      default_fee_percentage: 10,
      progressive_fees: [
        { hours_before: 24, fee_percentage: 0 },
        { hours_before: 12, fee_percentage: 50 },
        { hours_before: 0, fee_percentage: 100 },
      ],
    },
    required: false,
  })
  @IsOptional()
  @IsObject()
  cancellation_policy?: any;

  @ApiProperty({ description: 'Data de início da disponibilidade', example: '2025-01-01', required: false })
  @IsOptional()
  start_date?: Date;

  @ApiProperty({ description: 'Data de fim da disponibilidade', example: '2025-12-31', required: false })
  @IsOptional()
  end_date?: Date;

  @ApiProperty({ description: 'Hora de início', example: '08:00:00', required: false })
  @IsOptional()
  start_time?: string;

  @ApiProperty({ description: 'Hora de fim', example: '18:00:00', required: false })
  @IsOptional()
  end_time?: string;

  @ApiProperty({ description: 'Dias da semana (1-7 separados por vírgula)', example: '1,2,3,4,5', required: false })
  @IsOptional()
  @IsString()
  week_days?: string;

  @ApiProperty({ description: 'Capacidade máxima disponível', example: 50, required: false })
  @IsOptional()
  capacity?: number;

  @ApiProperty({ description: 'Preço base', example: 1000.00, required: false })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  price?: number;

  @ApiProperty({
    description: 'Se o pagamento é obrigatório',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  requires_payment?: boolean;

}
