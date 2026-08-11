import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class ProviderFilterDto extends PaginationDto {
  @ApiProperty({
    description: 'Filtrar por nome da empresa',
    example: 'Hotel',
    required: false,
  })
  @IsOptional()
  @IsString()
  company_name?: string;

  @ApiProperty({
    description: 'Filtrar por status de verificação',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_verified?: boolean;

  @ApiProperty({
    description: 'Filtrar por cidade/endereço',
    example: 'Luanda',
    required: false,
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({
    description: 'Filtrar por latitude (busca aproximada)',
    example: -25.9692,
    required: false,
  })
  @IsOptional()
  @IsString()
  latitude?: string;

  @ApiProperty({
    description: 'Filtrar por longitude (busca aproximada)',
    example: 32.5732,
    required: false,
  })
  @IsOptional()
  @IsString()
  longitude?: string;

  @ApiProperty({
    description: 'Ordenar por campo',
    example: 'company_name',
    enum: ['company_name', 'created_at', 'is_verified', 'latitude', 'longitude'],
    required: false,
  })
  @IsOptional()
  @IsString()
  sort_by?: 'company_name' | 'created_at' | 'is_verified' | 'latitude' | 'longitude';

  @ApiProperty({
    description: 'Direção da ordenação',
    example: 'ASC',
    enum: ['ASC', 'DESC'],
    required: false,
  })
  @IsOptional()
  @IsString()
  sort_order?: 'ASC' | 'DESC';
}
