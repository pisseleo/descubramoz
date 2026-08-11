import { IsOptional, IsEnum, IsString, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ProviderRequestStatus } from '../../../entities/provider-request.entity';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class FilterProviderRequestDto extends PaginationDto {
  @ApiProperty({
    description: 'Status da solicitação',
    enum: ProviderRequestStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(ProviderRequestStatus, { message: 'Status deve ser um valor válido' })
  status?: ProviderRequestStatus;

  @ApiProperty({
    description: 'Buscar por nome completo ou empresa',
    example: 'João Silva',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Termo de busca deve ser uma string' })
  search?: string;

  @ApiProperty({
    description: 'Data de início para filtrar por data de criação',
    example: '2024-01-01',
    required: false,
  })
  @IsOptional()
  @IsDateString({}, { message: 'Data de início deve ser uma data válida' })
  startDate?: string;

  @ApiProperty({
    description: 'Data de fim para filtrar por data de criação',
    example: '2024-12-31',
    required: false,
  })
  @IsOptional()
  @IsDateString({}, { message: 'Data de fim deve ser uma data válida' })
  endDate?: string;



  @ApiProperty({
    description: 'Campo para ordenação',
    example: 'createdAt',
    default: 'createdAt',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Campo de ordenação deve ser uma string' })
  sortBy?: string = 'createdAt';

  @ApiProperty({
    description: 'Direção da ordenação',
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
    required: false,
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'], { message: 'Direção da ordenação deve ser ASC ou DESC' })
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}