import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsNumber, Length, Min } from 'class-validator';

export class CreateSubcategoryDto {
  @ApiProperty({ description: 'ID da categoria pai', example: 1 })
  @IsNumber()
  @Min(1)
  category_id: number;

  @ApiProperty({ description: 'Nome da subcategoria', example: 'Hotéis de Luxo' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Descrição da subcategoria',
    example: 'Hotéis 5 estrelas com serviços premium',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @ApiProperty({
    description: 'Ícone da subcategoria',
    example: 'luxury-hotel-icon',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 50)
  icon?: string;

  @ApiProperty({
    description: 'Se a subcategoria está ativa',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}