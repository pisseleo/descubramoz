import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ProdutoType } from '../../../entities/produto.entity';

export enum ProviderProductStatus {
  ALL = 'all',
  PUBLISHED = 'published',
  PENDING = 'pending',
  DRAFT = 'draft',
  REJECTED = 'rejected'
}

export enum ProviderProductSortBy {
  CREATED_AT = 'created_at',
  UPDATED_AT = 'updated_at',
  NAME = 'name',
  VIEWS = 'views',
  FAVORITES = 'favorites',
  BOOKINGS = 'bookings',
  RATING = 'rating',
  PRICE = 'average_price'
}

export enum ProviderProductSortOrder {
  ASC = 'ASC',
  DESC = 'DESC'
}

export class ProviderProductsFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Status dos produtos para filtrar',
    enum: ProviderProductStatus,
    example: ProviderProductStatus.PUBLISHED
  })
  @IsOptional()
  @IsEnum(ProviderProductStatus)
  status?: ProviderProductStatus = ProviderProductStatus.ALL;

  @ApiPropertyOptional({
    description: 'Buscar por nome do produto',
    example: 'safari'
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'ID da categoria',
    example: 1
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  category_id?: number;

  @ApiPropertyOptional({
    description: 'Tipo do produto',
    enum: ProdutoType,
    example: ProdutoType.ATRACAO
  })
  @IsOptional()
  @IsEnum(ProdutoType)
  type?: ProdutoType;

  @ApiPropertyOptional({
    description: 'Preço mínimo',
    example: 50
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min_price?: number;

  @ApiPropertyOptional({
    description: 'Preço máximo',
    example: 200
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  max_price?: number;

  @ApiPropertyOptional({
    description: 'Campo para ordenação',
    enum: ProviderProductSortBy,
    example: ProviderProductSortBy.CREATED_AT
  })
  @IsOptional()
  @IsEnum(ProviderProductSortBy)
  sort_by?: ProviderProductSortBy = ProviderProductSortBy.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Ordem da ordenação',
    enum: ProviderProductSortOrder,
    example: ProviderProductSortOrder.DESC
  })
  @IsOptional()
  @IsEnum(ProviderProductSortOrder)
  sort_order?: ProviderProductSortOrder = ProviderProductSortOrder.DESC;
}
