import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsBooleanString, IsNumber, IsString, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export enum ReviewSortBy {
  CREATED_AT = 'created_at',
  RATING = 'rating',
  HELPFUL_VOTES = 'helpful_votes',
  VISITED_DATE = 'visited_date'
}

export enum ReviewSortOrder {
  ASC = 'ASC',
  DESC = 'DESC'
}

export class ReviewSearchDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'ID do provider para filtrar reviews',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  provider_id?: number;

  @ApiPropertyOptional({
    description: 'ID do produto para filtrar reviews',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  produto_id?: number;

  @ApiPropertyOptional({
    description: 'ID do usuário para filtrar reviews',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  user_id?: number;

  @ApiPropertyOptional({
    description: 'Rating mínimo para filtrar reviews',
    example: 4,
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min_rating?: number;

  @ApiPropertyOptional({
    description: 'Rating máximo para filtrar reviews',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  max_rating?: number;

  @ApiPropertyOptional({
    description: 'Filtrar apenas reviews verificadas (com booking)',
    example: true,
  })
  @IsOptional()
  @IsBooleanString()
  is_verified?: string;

  @ApiPropertyOptional({
    description: 'Filtrar apenas reviews aprovadas',
    example: true,
  })
  @IsOptional()
  @IsBooleanString()
  is_approved?: string;

  @ApiPropertyOptional({
    description: 'Filtrar apenas reviews moderadas por admin',
    example: false,
  })
  @IsOptional()
  @IsBooleanString()
  moderated_by_admin?: string;

  @ApiPropertyOptional({
    description: 'Listar avaliações com pros',
    example: true,
  })
  @IsOptional()
  @IsBooleanString()
  avaliacoes_com_pros?: string;

  @ApiPropertyOptional({
    description: 'Listar avaliações com cons',
    example: true,
  })
  @IsOptional()
  @IsBooleanString()
  avaliacoes_com_cons?: string;

  @ApiPropertyOptional({
    description: 'Buscar por texto no comentário ou título',
    example: 'excelente',
  })
  @IsOptional()
  @IsString()
  search_text?: string;

  @ApiPropertyOptional({
    description: 'Campo para ordenação',
    enum: ReviewSortBy,
    example: ReviewSortBy.CREATED_AT,
  })
  @IsOptional()
  @IsEnum(ReviewSortBy)
  sort_by?: ReviewSortBy = ReviewSortBy.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Ordem da ordenação',
    enum: ReviewSortOrder,
    example: ReviewSortOrder.DESC,
  })
  @IsOptional()
  @IsEnum(ReviewSortOrder)
  sort_order?: ReviewSortOrder = ReviewSortOrder.DESC;
}