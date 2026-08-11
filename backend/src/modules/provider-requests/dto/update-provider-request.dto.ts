import { IsEnum, IsOptional, IsString, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProviderRequestStatus } from '../../../entities/provider-request.entity';

export class UpdateProviderRequestDto {
  @ApiProperty({
    description: 'Status da solicitação',
    enum: ProviderRequestStatus,
    example: ProviderRequestStatus.APPROVED,
  })
  @IsOptional()
  @IsEnum(ProviderRequestStatus, { message: 'Status deve ser um valor válido' })
  status?: ProviderRequestStatus;

  @ApiProperty({
    description: 'Observações do administrador',
    example: 'Aprovado após verificação dos documentos',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  notes?: string;

  @ApiProperty({
    description: 'ID do administrador que processou',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber({}, { message: 'ID do processador deve ser um número' })
  processedBy?: number;
}