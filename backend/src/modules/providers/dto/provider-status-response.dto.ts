import { ApiProperty } from '@nestjs/swagger';

export class ProviderStatusResponseDto {
  @ApiProperty({ description: 'ID do provider', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome da empresa', example: 'Turismo Moçambique Lda' })
  company_name: string;

  @ApiProperty({ description: 'Email da empresa', example: 'info@turismo.mz' })
  company_email: string;

  @ApiProperty({ description: 'Se o provider está verificado', example: false })
  is_verified: boolean;

  @ApiProperty({ description: 'Data de verificação (se verificado)', example: '2024-01-15T10:30:00Z', nullable: true })
  verification_date: Date | null;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-10T14:20:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Estado do provider', example: 'PENDENTE_APROVAÇÃO' })
  status: string;

  @ApiProperty({ description: 'Informações do proprietário' })
  owner: {
    id: number;
    name: string;
    email: string;
  };
}
