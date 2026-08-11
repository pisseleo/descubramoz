import { ApiProperty } from '@nestjs/swagger';

export class ReviewStatsDto {
  @ApiProperty({ description: 'Total de reviews', example: 150 })
  total: number;

  @ApiProperty({ description: 'Rating médio', example: 4.2 })
  average_rating: number;

  @ApiProperty({ 
    description: 'Distribuição de ratings (1-5 estrelas)',
    example: { '1': 5, '2': 10, '3': 25, '4': 60, '5': 50 }
  })
  rating_distribution: { [key: number]: number };

  @ApiProperty({ description: 'Reviews verificadas', example: 120 })
  verified_reviews: number;

  @ApiProperty({ description: 'Reviews aprovadas', example: 145 })
  approved_reviews: number;
}
