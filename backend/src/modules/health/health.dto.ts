import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ description: 'Status da aplicação', example: 'ok' })
  status: string;

  @ApiProperty({ description: 'Timestamp da verificação', example: '2025-07-10T14:30:00.000Z' })
  timestamp: string;

  @ApiProperty({ description: 'Tempo de atividade da aplicação em segundos', example: 12345.67 })
  uptime: number;
}