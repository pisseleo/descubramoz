import { ApiProperty } from '@nestjs/swagger';

export class ProviderStatsDto {
  @ApiProperty({ description: 'ID do provider', example: 1 })
  provider_id: number;

  @ApiProperty({ description: 'Nome da empresa', example: 'Turismo Moçambique Lda' })
  company_name: string;

  @ApiProperty({ description: 'Total de postagens', example: 25 })
  total_postagens: number;

  @ApiProperty({ description: 'Total de visualizações de todas postagens', example: 15000 })
  total_visualizacoes: number;

  @ApiProperty({ description: 'Total de favoritados de todas postagens', example: 450 })
  total_favoritados: number;

  @ApiProperty({ description: 'Total de reservas de todas postagens', example: 320 })
  total_reservas: number;

  @ApiProperty({ description: 'Postagens publicadas', example: 20 })
  postagens_publicadas: number;

  @ApiProperty({ description: 'Postagens pendentes', example: 3 })
  postagens_pendentes: number;

  @ApiProperty({ description: 'Postagens rascunho', example: 1 })
  postagens_rascunho: number;

  @ApiProperty({ description: 'Postagens rejeitadas', example: 1 })
  postagens_rejeitadas: number;

  @ApiProperty({ description: 'Total de reviews', example: 85 })
  total_reviews: number;

  @ApiProperty({ description: 'Rating médio', example: 4.2 })
  rating_medio: number;

  @ApiProperty({ description: 'Receita total', example: 25000.00 })
  receita_total: number;

  @ApiProperty({ description: 'Data da última atualização', example: '2024-01-18T10:30:00Z' })
  ultima_atualizacao: Date;
}
