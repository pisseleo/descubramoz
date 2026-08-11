import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsArray,
  IsEnum,
  IsUrl,
  Min,
  IsLatitude,
  IsLongitude,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProdutoType } from '../../../entities/produto.entity';
import { MozambiqueDate } from '../../../common/decorators/mozambique-date.decorator';

export class UpdateProdutoDto {
  @ApiPropertyOptional({ description: 'Nome do produto', example: 'Safari no Parque Nacional' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Slug único do produto', example: 'safari-parque-nacional' })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional({ description: 'Descrição completa do produto', example: 'Safari emocionante na natureza selvagem...' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Descrição curta do produto', example: 'Safari emocionante na natureza' })
  @IsOptional()
  @IsString()
  short_description?: string;

  @ApiPropertyOptional({ description: 'Endereço do produto', example: 'Parque Nacional da Gorongosa' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Latitude', example: -25.9692 })
  @IsOptional()
  @IsLatitude()
  @Type(() => Number)
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitude', example: 32.5732 })
  @IsOptional()
  @IsLongitude()
  @Type(() => Number)
  longitude?: number;

  @ApiPropertyOptional({ description: 'Preço médio', example: 150.00 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.average_price !== null && o.average_price !== undefined && o.average_price !== 0)
  @Min(0, { message: 'Preço médio deve ser maior ou igual a 0' })
  average_price?: number;

  @ApiPropertyOptional({ description: 'Duração média em minutos', example: 240 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.average_duration !== null && o.average_duration !== undefined && o.average_duration !== 0)
  @Min(1, { message: 'Duração média deve ser pelo menos 1 minuto' })
  average_duration?: number;

  @ApiPropertyOptional({ description: 'Idade mínima', example: 12 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.min_age !== null && o.min_age !== undefined && o.min_age !== 0)
  @Min(0, { message: 'Idade mínima deve ser maior ou igual a 0' })
  min_age?: number;

  @ApiPropertyOptional({ description: 'Capacidade máxima', example: 20 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.max_capacity !== null && o.max_capacity !== undefined && o.max_capacity !== 0)
  @Min(1, { message: 'Capacidade máxima deve ser pelo menos 1' })
  max_capacity?: number;

  @ApiPropertyOptional({ description: 'Amenidades disponíveis', example: ['WiFi', 'Estacionamento', 'Guia'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional({ description: 'Requisitos para participar', example: 'Roupa confortável, protetor solar' })
  @IsOptional()
  @IsString()
  requirements?: string;

  @ApiPropertyOptional({ description: 'Tipo do produto', enum: ProdutoType, example: ProdutoType.ATRACAO })
  @IsOptional()
  @IsEnum(ProdutoType)
  type?: ProdutoType;

  @ApiPropertyOptional({ description: 'Se está disponível', example: true })
  @IsOptional()
  @IsBoolean()
  is_available?: boolean;

  @ApiPropertyOptional({ description: 'Se é destaque', example: false })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;

  @ApiPropertyOptional({ description: 'URL para reserva externa', example: 'https://booking.com/safari' })
  @IsOptional()
  @ValidateIf((o) => o.booking_url !== null && o.booking_url !== undefined && o.booking_url !== '')
  @IsUrl({}, { message: 'URL para reserva deve ser uma URL válida' })
  booking_url?: string;

  @ApiPropertyOptional({ description: 'Política de cancelamento', example: { '24h': 'Gratuito', '48h': '50%' } })
  @IsOptional()
  cancellation_policy?: any;

  @ApiPropertyOptional({ description: 'ID da categoria', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  category_id?: number;

  @ApiPropertyOptional({ description: 'ID da subcategoria', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.subcategory_id !== null && o.subcategory_id !== undefined && o.subcategory_id !== 0)
  @IsNumber({}, { message: 'ID da subcategoria deve ser um número válido' })
  subcategory_id?: number;

  @ApiPropertyOptional({ description: 'ID da cidade', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.city_id !== null && o.city_id !== undefined && o.city_id !== 0)
  @IsNumber({}, { message: 'ID da cidade deve ser um número válido' })
  city_id?: number;

  @ApiPropertyOptional({ description: 'ID do distrito', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.district_id !== null && o.district_id !== undefined && o.district_id !== 0)
  @IsNumber({}, { message: 'ID do distrito deve ser um número válido' })
  district_id?: number;

  // Campos de disponibilidade
  @ApiPropertyOptional({
    description: 'Data de início da disponibilidade',
    example: '2025-01-01',
  })
  @IsOptional()
  @MozambiqueDate()
  start_date?: Date;

  @ApiPropertyOptional({
    description: 'Data final da disponibilidade',
    example: '2025-12-31',
  })
  @IsOptional()
  @MozambiqueDate()
  end_date?: Date;

  @ApiPropertyOptional({
    description: 'Hora de início',
    example: '08:00:00',
  })
  @IsOptional()
  @IsString()
  start_time?: string;

  @ApiPropertyOptional({
    description: 'Hora de término',
    example: '18:00:00',
  })
  @IsOptional()
  @IsString()
  end_time?: string;

  @ApiPropertyOptional({
    description: 'Dias da semana (1-7) separados por vírgula',
    example: '1,2,3,4,5',
  })
  @IsOptional()
  @IsString()
  week_days?: string;

  @ApiPropertyOptional({
    description: 'Capacidade máxima',
    example: 50,
  })
  @IsOptional()
  @Type(() => Number)
  capacity?: number;

  @ApiPropertyOptional({
    description: 'Preço base',
    example: 100.0,
  })
  @IsOptional()
  @Type(() => Number)
  @ValidateIf((o) => o.price !== null && o.price !== undefined && o.price !== 0)
  @Min(0, { message: 'Preço deve ser maior ou igual a 0' })
  price?: number;

  @ApiPropertyOptional({
    description: 'Se o pagamento é obrigatório',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  requires_payment?: boolean;

  @ApiPropertyOptional({
    description: 'Se o produto requer pré-reserva',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  requires_reservation?: boolean;

  @ApiPropertyOptional({
    description: 'Se o produto precisa de check-in/check-out',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  requires_checkin?: boolean;

  // Campos ignorados (não usados no update, mas aceitos para compatibilidade)
  @ApiPropertyOptional({
    description: 'Imagens do produto (ignorado no update)',
    example: [],
  })
  @IsOptional()
  images?: any;

  @ApiPropertyOptional({
    description: 'Imagem principal (ignorado no update)',
    example: '',
  })
  @IsOptional()
  main_image?: any;
}