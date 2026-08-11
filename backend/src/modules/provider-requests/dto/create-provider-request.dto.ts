import { IsEmail, IsNotEmpty, IsString, Length, IsOptional, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProviderRequestDto {
  @ApiProperty({
    description: 'Nome completo do solicitante',
    example: 'João Silva Santos',
  })
  @IsNotEmpty({ message: 'Nome completo é obrigatório' })
  @IsString({ message: 'Nome completo deve ser uma string' })
  @Length(2, 255, { message: 'Nome completo deve ter entre 2 e 255 caracteres' })
  fullName: string;

  @ApiProperty({
    description: 'Nome da empresa/negócio',
    example: 'Turismo Silva Ltda',
  })
  @IsNotEmpty({ message: 'Nome da empresa é obrigatório' })
  @IsString({ message: 'Nome da empresa deve ser uma string' })
  @Length(2, 255, { message: 'Nome da empresa deve ter entre 2 e 255 caracteres' })
  companyName: string;

  @ApiProperty({
    description: 'Email de contato',
    example: 'joao@turismosilva.com',
  })
  @IsNotEmpty({ message: 'Email é obrigatório' })
  @IsEmail({}, { message: 'Email deve ter um formato válido' })
  email: string;

  @ApiProperty({
    description: 'Número de celular (formato: +244 9XX XXX XXX)',
    example: '+244 912 345 678',
  })
  @IsNotEmpty({ message: 'Número de celular é obrigatório' })
  @IsString({ message: 'Número de celular deve ser uma string' })
  @Matches(/^\+244\s?9[0-9]{8}$/, {
    message: 'Número de celular deve estar no formato +244 9XX XXX XXX (Angola)',
  })
  phoneNumber: string;

  @ApiProperty({
    description: 'Observações adicionais (opcional)',
    example: 'Especializado em turismo de aventura',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  notes?: string;
}