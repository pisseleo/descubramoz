import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, MinLength, MaxLength, IsNumber, Min } from 'class-validator';
import { RequestType } from '../../../entities/account-access-request.entity';

export class RequestAdminAccessDto {
  @ApiProperty({
    description: 'Tipo de acesso solicitado',
    enum: RequestType,
    example: RequestType.ADMIN_ACCESS,
  })
  @IsEnum(RequestType)
  request_type: RequestType;

  @ApiProperty({
    description: 'Motivo da solicitação',
    example: 'Preciso de acesso administrativo para gerenciar conteúdo do sistema',
    minLength: 10,
    maxLength: 1000,
  })
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason: string;

  @ApiProperty({
    description: 'ID do provider (apenas para solicitações de provider_access)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  provider_id?: number;
}
