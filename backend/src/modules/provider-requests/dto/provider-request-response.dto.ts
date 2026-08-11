import { ApiProperty } from '@nestjs/swagger';
import { ProviderRequestStatus } from '../../../entities/provider-request.entity';

export class ProviderRequestResponseDto {
  @ApiProperty({
    description: 'ID da solicitação',
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Nome completo do solicitante',
    example: 'João Silva Santos',
  })
  fullName: string;

  @ApiProperty({
    description: 'Nome da empresa/negócio',
    example: 'Turismo Silva Ltda',
  })
  companyName: string;

  @ApiProperty({
    description: 'Email de contato',
    example: 'joao@turismosilva.com',
  })
  email: string;

  @ApiProperty({
    description: 'Número de celular',
    example: '+244 912 345 678',
  })
  phoneNumber: string;

  @ApiProperty({
    description: 'Status da solicitação',
    enum: ProviderRequestStatus,
    example: ProviderRequestStatus.PENDING,
  })
  status: ProviderRequestStatus;

  @ApiProperty({
    description: 'Observações da solicitação',
    example: 'Especializado em turismo de aventura',
    nullable: true,
  })
  notes: string | null;

  @ApiProperty({
    description: 'ID do administrador que processou',
    example: 1,
    nullable: true,
  })
  processedBy: number | null;

  @ApiProperty({
    description: 'Data de processamento',
    example: '2024-01-15T10:30:00Z',
    nullable: true,
  })
  processedAt: Date | null;

  @ApiProperty({
    description: 'Data de criação',
    example: '2024-01-10T14:20:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Data de atualização',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;
}

export class ProviderRequestStatisticsDto {
  @ApiProperty({
    description: 'Total de solicitações',
    example: 150,
  })
  total: number;

  @ApiProperty({
    description: 'Solicitações pendentes',
    example: 25,
  })
  pending: number;

  @ApiProperty({
    description: 'Solicitações aprovadas',
    example: 100,
  })
  approved: number;

  @ApiProperty({
    description: 'Solicitações rejeitadas',
    example: 25,
  })
  rejected: number;

  @ApiProperty({
    description: 'Solicitações do mês atual',
    example: 15,
  })
  thisMonth: number;

  @ApiProperty({
    description: 'Solicitações da semana atual',
    example: 5,
  })
  thisWeek: number;
}