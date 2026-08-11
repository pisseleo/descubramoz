import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum, IsPositive, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ProdutoType } from '../../../entities/produto.entity';

export class ProdutosSearchDto {
  @ApiProperty({
    description: 'Nome da localização (país, província, distrito ou cidade)',
    required: false,
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ 
    description: 'ID(s) da categoria. Pode ser um único ID ou múltiplos IDs separados por vírgula', 
    required: false,
    example: '2' // ou '2,3,4' para múltiplas categorias
  })
  @IsOptional()
  category_id?: string | number; // Aceita tanto string quanto number para compatibilidade

  @ApiProperty({ description: 'Nome da categoria', required: false })
  @IsOptional()
  @IsString()
  category_name?: string;

  @ApiProperty({ description: 'ID da subcategoria', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  subcategory_id?: number;

  @ApiProperty({ description: 'Nome da subcategoria', required: false })
  @IsOptional()
  @IsString()
  subcategory_name?: string;

  @ApiProperty({ description: 'ID do provider', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  provider_id?: number;

  @ApiProperty({ description: 'Preço mínimo', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min_price?: number;

  @ApiProperty({ description: 'Preço máximo', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_price?: number;

  @ApiProperty({ description: 'Nome do país', required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ description: 'Nome da província', required: false })
  @IsOptional()
  @IsString()
  province?: string;

  @ApiProperty({ description: 'Nome do distrito', required: false })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiProperty({ description: 'Nome da cidade', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({
    description: 'Tipo do produto',
    enum: ProdutoType,
    required: false,
  })
  @IsOptional()
  @IsEnum(ProdutoType)
  type?: ProdutoType;

  @ApiProperty({ description: 'Idade mínima', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min_age?: number;

  @ApiProperty({ description: 'Capacidade máxima', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  max_capacity?: number;

  @ApiProperty({ description: 'Duração mínima em minutos', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  min_duration?: number;

  @ApiProperty({ description: 'Duração máxima em minutos', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_duration?: number;

  @ApiProperty({ description: 'Número da página', required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Limite de resultados por página',
    required: false,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}
