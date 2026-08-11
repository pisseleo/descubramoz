import { ApiProperty } from '@nestjs/swagger';

export class ReviewResponseDto {
  @ApiProperty({ description: 'ID da review', example: 1 })
  id: number;

  @ApiProperty({ description: 'Rating da review', example: 5, minimum: 1, maximum: 5 })
  rating: number;

  @ApiProperty({ description: 'Título da review', example: 'Excelente experiência!', nullable: true })
  title: string | null;

  @ApiProperty({ description: 'Comentário da review', example: 'Foi uma experiência incrível...', nullable: true })
  comment: string | null;

  @ApiProperty({ description: 'Pontos positivos', example: 'Localização excelente, atendimento ótimo', nullable: true })
  pros: string | null;

  @ApiProperty({ description: 'Pontos negativos', example: 'Preço um pouco alto', nullable: true })
  cons: string | null;

  @ApiProperty({ description: 'Data da visita', example: '2024-01-15', nullable: true })
  visited_date: Date | null;

  @ApiProperty({ description: 'Se a review é verificada (tem booking)', example: true })
  is_verified: boolean;

  @ApiProperty({ description: 'Se a review foi aprovada', example: true })
  is_approved: boolean;

  @ApiProperty({ description: 'Se foi moderada por admin', example: false })
  moderated_by_admin: boolean;

  @ApiProperty({ description: 'Votos úteis', example: 10 })
  helpful_votes: number;

  @ApiProperty({ description: 'Total de votos', example: 15 })
  total_votes: number;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-10T14:30:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Informações do usuário' })
  user: {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
  };

  @ApiProperty({ description: 'Informações do produto' })
  produto: {
    id: number;
    name: string;
    slug: string;
    short_description: string | null;
  };

  @ApiProperty({ description: 'Informações do provider', nullable: true })
  provider?: {
    id: number;
    company_name: string;
    logo: string | null;
  };
}
