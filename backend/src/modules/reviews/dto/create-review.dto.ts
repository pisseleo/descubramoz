import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min, Max, IsDateString, Length } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({ description: 'ID do usuário', example: 1 })
  @IsNumber()
  @Min(1)
  user_id: number;

  @ApiProperty({ description: 'ID do produto', example: 1 })
  @IsNumber()
  @Min(1)
  produto_id: number;

  @ApiProperty({ description: 'ID da reserva', example: 1, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  booking_id?: number;

  @ApiProperty({
    description: 'Avaliação (1-5)',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({
    description: 'Título da avaliação',
    example: 'Experiência incrível!',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 200)
  title?: string;

  @ApiProperty({
    description: 'Comentário',
    example: 'Foi uma experiência única e inesquecível...',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  comment?: string;

  @ApiProperty({
    description: 'Pontos positivos',
    example: 'Guia experiente, paisagens deslumbrantes',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  pros?: string;

  @ApiProperty({
    description: 'Pontos negativos',
    example: 'Transporte um pouco desconfortável',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  cons?: string;

  @ApiProperty({
    description: 'Data da visita',
    example: '2025-01-15',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  visited_date?: string;
}
