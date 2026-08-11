import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProdutoType } from '../../../entities/produto.entity';
import { MozambiqueDate } from '../../../common/decorators/mozambique-date.decorator';

export class CreateProdutoWithImagesDto {
  @ApiProperty({ description: 'Nome do produto', example: 'Safari no Parque Nacional' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Slug único do produto', example: 'safari-parque-nacional' })
  @IsString()
  slug: string;

  @ApiProperty({ description: 'Descrição completa do produto', example: 'Safari emocionante na natureza selvagem...' })
  @IsString()
  description: string;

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

  @ApiProperty({ description: 'Tipo do produto', enum: ProdutoType, example: ProdutoType.ATRACAO })
  @IsEnum(ProdutoType)
  type: ProdutoType;

  @ApiPropertyOptional({ description: 'Se está disponível', example: true })
  @IsOptional()
  @IsBoolean()
  is_available?: boolean = true;

  @ApiPropertyOptional({ description: 'Se é destaque', example: false })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean = false;

  @ApiPropertyOptional({ description: 'URL para reserva externa', example: 'https://booking.com/safari' })
  @IsOptional()
  @ValidateIf((o) => o.booking_url !== null && o.booking_url !== undefined && o.booking_url !== '')
  @IsUrl({}, { message: 'URL para reserva deve ser uma URL válida' })
  booking_url?: string;

  @ApiPropertyOptional({ description: 'Política de cancelamento', example: { '24h': 'Gratuito', '48h': '50%' } })
  @IsOptional()
  cancellation_policy?: any;

  @ApiProperty({ description: 'ID da categoria', example: 1 })
  @Type(() => Number)
  @IsNumber()
  category_id: number;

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

  @ApiPropertyOptional({
    description: 'Imagens do produto em base64 (opcional quando enviado via multipart/form-data com files)',
    example: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(10, { message: 'Máximo de 10 imagens permitidas' })
  images?: string[];

  @ApiPropertyOptional({ description: 'Imagem principal (primeira da lista será a principal)', example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...' })
  @IsOptional()
  @IsString()
  main_image?: string;

  //Campos de disponibilidade
  @ApiProperty({
    description: 'Data de início da disponibilidade',
    example: '2025-01-01',
    required: false,
  })
  @IsOptional()
  @MozambiqueDate()
  start_date?: Date;

  @ApiProperty({
    description: 'Data final da disponibilidade',
    example: '2025-12-31',
    required: false,
  })
  @IsOptional()
  @MozambiqueDate()
  end_date?: Date;

  @ApiProperty({
    description: 'Hora de início',
    example: '08:00:00',
    required: false,
  })
  @IsOptional()
  @IsString()
  start_time?: string;

  @ApiProperty({
    description: 'Hora de término',
    example: '18:00:00',
    required: false,
  })
  @IsOptional()
  @IsString()
  end_time?: string;

  @ApiProperty({
    description: 'Dias da semana (1-7) separados por vírgula',
    example: '1,2,3,4,5',
    required: false,
  })
  @IsOptional()
  @IsString()
  week_days?: string;

  @ApiProperty({
    description: 'Capacidade máxima',
    example: 50,
    required: false,
  })
  @IsOptional()
  capacity?: number;

  @ApiProperty({
    description: 'Preço base',
    example: 100.0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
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

}
