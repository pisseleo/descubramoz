import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean, IsNumber, IsEmail, MaxLength } from 'class-validator';
import { PreferredLanguage, UserType } from '../../../entities/user.entity';

export class UpdateProviderUserDto {
  @ApiProperty({ description: 'Nome do usuário', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: 'Email do usuário', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: 'Tipo de usuário', enum: UserType, required: false })
  @IsOptional()
  @IsEnum(UserType)
  user_type?: UserType;

  @ApiProperty({ description: 'Telefone do usuário', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Idioma preferido', enum: PreferredLanguage, required: false })
  @IsOptional()
  @IsEnum(PreferredLanguage)
  preferred_language?: PreferredLanguage;

  @ApiProperty({ description: 'ID do papel/role', required: false })
  @IsOptional()
  @IsNumber()
  role_id?: number;

  @ApiProperty({ description: 'ID do provedor', required: false })
  @IsOptional()
  @IsNumber()
  provider_id?: number;

  @ApiProperty({ description: 'Status ativo do usuário', required: false })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty({ description: 'Email verificado', required: false })
  @IsOptional()
  @IsBoolean()
  email_verified?: boolean;

  @ApiProperty({ description: 'Sobrenome do usuário', required: false })
  @IsOptional()
  @IsString()
  last_name?: string;

  @ApiProperty({ description: 'ID do país', required: false })
  @IsOptional()
  @IsNumber()
  country_id?: number;

  @ApiProperty({ description: 'ID da província', required: false })
  @IsOptional()
  @IsNumber()
  province_id?: number;

  @ApiProperty({ description: 'ID do distrito', required: false })
  @IsOptional()
  @IsNumber()
  district_id?: number;

  @ApiProperty({ description: 'NUIT (Número Único de Identificação Tributária)', required: false })
  @IsOptional()
  @IsString()
  nuit?: string;

  @ApiProperty({ description: 'Tipo adicional', required: false })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({ description: 'Avatar do usuário', required: false })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiProperty({ description: 'Nacionalidade do usuário', required: false })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiProperty({ description: 'ID do documento', required: false })
  @IsOptional()
  @IsString()
  document_id?: string;

  @ApiProperty({ description: 'Tipo do documento', required: false })
  @IsOptional()
  @IsString()
  document_type?: string;

  @ApiProperty({
    description: 'Endereço do usuário',
    example: 'Av. Julius Nyerere, 123',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;
}