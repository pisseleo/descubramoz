import { IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ProviderUserAssignmentDto {
  @ApiProperty({
    description: 'ID do usuário a ser associado',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID do usuário é obrigatório' })
  @IsNumber({}, { message: 'ID do usuário deve ser um número' })
  userId: number;
}

export class CreateProviderFromRequestDto {
  @ApiProperty({
    description: 'ID da solicitação de provedor',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID da solicitação é obrigatório' })
  @IsNumber({}, { message: 'ID da solicitação deve ser um número' })
  requestId: number;

  @ApiProperty({
    description: 'Nome da empresa (será usado como company_name)',
    example: 'Turismo Silva Ltda',
  })
  @IsNotEmpty({ message: 'Nome da empresa é obrigatório' })
  @IsString({ message: 'Nome da empresa deve ser uma string' })
  companyName: string;

  @ApiProperty({
    description: 'Endereço da empresa',
    example: 'Rua das Flores, 123, Luanda',
  })
  @IsNotEmpty({ message: 'Endereço é obrigatório' })
  @IsString({ message: 'Endereço deve ser uma string' })
  address: string;

  @ApiProperty({
    description: 'Latitude da localização',
    example: -8.8390,
    required: false,
  })
  @IsOptional()
  @IsNumber({}, { message: 'Latitude deve ser um número' })
  latitude?: number;

  @ApiProperty({
    description: 'Longitude da localização',
    example: 13.2894,
    required: false,
  })
  @IsOptional()
  @IsNumber({}, { message: 'Longitude deve ser um número' })
  longitude?: number;

  @ApiProperty({
    description: 'Descrição da empresa',
    example: 'Empresa especializada em turismo de aventura em Angola',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Descrição deve ser uma string' })
  description?: string;

  @ApiProperty({
    description: 'Lista de usuários a serem associados ao provedor',
    type: [ProviderUserAssignmentDto],
  })
  @IsArray({ message: 'Usuários deve ser um array' })
  @ValidateNested({ each: true })
  @Type(() => ProviderUserAssignmentDto)
  users: ProviderUserAssignmentDto[];

  @ApiProperty({
    description: 'Observações administrativas',
    example: 'Provedor criado após verificação completa dos documentos',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  adminNotes?: string;
}