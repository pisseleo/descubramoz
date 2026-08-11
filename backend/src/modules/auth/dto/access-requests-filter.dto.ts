import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString, IsNumber } from 'class-validator';
import { RequestType, RequestStatus } from '../../../entities/account-access-request.entity';

export class AccessRequestsFilterDto {
  @ApiProperty({ 
    description: 'Tipo de solicitação',
    enum: RequestType,
    required: false 
  })
  @IsOptional()
  @IsEnum(RequestType)
  request_type?: RequestType;

  @ApiProperty({ 
    description: 'Status da solicitação',
    enum: RequestStatus,
    required: false 
  })
  @IsOptional()
  @IsEnum(RequestStatus)
  status?: RequestStatus;

  @ApiProperty({ 
    description: 'ID do usuário que solicitou',
    required: false 
  })
  @IsOptional()
  @IsNumber()
  requested_by_id?: number;

  @ApiProperty({ 
    description: 'ID do provider (para solicitações de provider)',
    required: false 
  })
  @IsOptional()
  @IsNumber()
  provider_id?: number;

  @ApiProperty({ 
    description: 'Buscar por nome ou email do solicitante',
    required: false 
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ 
    description: 'Número da página',
    default: 1,
    required: false 
  })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ 
    description: 'Resultados por página',
    default: 10,
    required: false 
  })
  @IsOptional()
  @IsNumber()
  limit?: number = 10;
}

