import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, MinLength, MaxLength } from 'class-validator';
import { RequestStatus } from '../../../entities/account-access-request.entity';

export class ReviewAccessRequestDto {
  @ApiProperty({
    description: 'Status da revisão',
    enum: RequestStatus,
    example: RequestStatus.APPROVED,
  })
  @IsEnum(RequestStatus)
  status: RequestStatus;

  @ApiProperty({
    description: 'Notas do administrador',
    example: 'Acesso aprovado após verificação das credenciais',
    required: false,
    minLength: 5,
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  admin_notes?: string;

  @ApiProperty({
    description: 'Motivo da rejeição (apenas se status for REJECTED)',
    example: 'Credenciais insuficientes para o nível de acesso solicitado',
    required: false,
    minLength: 5,
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  rejection_reason?: string;
}
