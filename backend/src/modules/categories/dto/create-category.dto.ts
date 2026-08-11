import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, Length } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ description: 'Nome da categoria', example: 'Praias' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Descrição da categoria',
    example: 'Praias e locais costeiros',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @ApiProperty({
    description: 'Ícone da categoria',
    example: 'beach-icon',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 100)
  icon?: string;

  @ApiProperty({
    description: 'Se a categoria está ativa',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
