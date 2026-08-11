import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export enum ProdutoStatus {
  ALL = 'all',
  PUBLISHED = 'published',
  PENDING = 'pending',
  DRAFT = 'draft',
  REJECTED = 'rejected'
}

export enum ProdutoSortBy {
  CREATED_AT = 'created_at',
  UPDATED_AT = 'updated_at',
  NAME = 'name',
  VIEWS = 'views',
  FAVORITES = 'favorites',
  BOOKINGS = 'bookings',
  RATING = 'rating'
}

export enum ProdutoSortOrder {
  ASC = 'ASC',
  DESC = 'DESC'
}

export class MyProductsFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Status dos produtos para filtrar',
    enum: ProdutoStatus,
    example: ProdutoStatus.PUBLISHED
  })
  @IsOptional()
  @IsEnum(ProdutoStatus)
  status?: ProdutoStatus = ProdutoStatus.ALL;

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
  category_id?: number;

  @ApiPropertyOptional({
    description: 'Campo para ordenação',
    enum: ProdutoSortBy,
    example: ProdutoSortBy.CREATED_AT
  })
  @IsOptional()
  @IsEnum(ProdutoSortBy)
  sort_by?: ProdutoSortBy = ProdutoSortBy.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Ordem da ordenação',
    enum: ProdutoSortOrder,
    example: ProdutoSortOrder.DESC
  })
  @IsOptional()
  @IsEnum(ProdutoSortOrder)
  sort_order?: ProdutoSortOrder = ProdutoSortOrder.DESC;
}
