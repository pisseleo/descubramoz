import { ApiProperty } from '@nestjs/swagger';

export class CategoryWithCountResponseDto {
  @ApiProperty({
    description: 'ID da categoria',
    example: 1
  })
  id: number;

  @ApiProperty({
    description: 'Nome da categoria',
    example: 'Hospedagem'
  })
  name: string;

  @ApiProperty({
    description: 'Descrição da categoria',
    example: 'Hotéis, pousadas e acomodações'
  })
  description: string;

  @ApiProperty({
    description: 'Ícone da categoria',
    example: 'hotel'
  })
  icon: string;

  @ApiProperty({
    description: 'Cor da categoria',
    example: '#FF6B6B',
    required: false,
    nullable: true
  })
  color?: string | null;

  @ApiProperty({
    description: 'Se a categoria está ativa',
    example: true
  })
  is_active: boolean;

  @ApiProperty({
    description: 'Número de produtos na categoria',
    example: 15
  })
  product_count: number;
}
