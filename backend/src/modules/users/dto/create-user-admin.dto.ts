import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsEnum, IsBoolean, IsNumber, IsPositive, MinLength, MaxLength } from 'class-validator';
import { UserType, PreferredLanguage } from '../../../entities/user.entity';

export class CreateUserAdminDto {
  @ApiProperty({ description: 'Nome do usuário', example: 'João Silva' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Email do usuário', example: 'joao@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Senha do usuário', example: 'minhasenha123' })
  @IsString()
  @MinLength(6, { message: 'Senha deve ter pelo menos 6 caracteres' })
  password: string;

  @ApiProperty({
    description: 'Tipo de usuário',
    enum: UserType,
    example: UserType.PROVIDER,
  })
  @IsEnum(UserType)
  user_type: UserType;

  @ApiProperty({
    description: 'Telefone do usuário',
    example: '+258123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    description: 'Idioma preferido',
    enum: PreferredLanguage,
    example: PreferredLanguage.PT,
    required: false,
  })
  @IsOptional()
  @IsEnum(PreferredLanguage)
  preferred_language?: PreferredLanguage;

  @ApiProperty({
    description: 'ID do role a ser atribuído ao usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  role_id?: number;

  @ApiProperty({
    description: 'ID do provider para associar o usuário (apenas para user_type provider)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  provider_id?: number;

  @ApiProperty({
    description: 'Se o usuário está ativo',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty({
    description: 'Se o email foi verificado',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  email_verified?: boolean;

  @ApiProperty({
    description: 'Sobrenome do usuário',
    example: 'Silva',
    required: false,
  })
  @IsOptional()
  @IsString()
  last_name?: string;

  @ApiProperty({
    description: 'ID do país do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  country_id?: number;

  @ApiProperty({
    description: 'ID da província do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  province_id?: number;

  @ApiProperty({
    description: 'ID do distrito do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  district_id?: number;

  @ApiProperty({
    description: 'NUIT do usuário',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  nuit?: string;

  @ApiProperty({
    description: 'Tipo do usuário',
    example: 'individual',
    required: false,
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({
    description: 'Avatar do usuário (URL)',
    example: 'https://example.com/avatar.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  avatar?: string;



  @ApiProperty({
    description: 'Nacionalidade do usuário',
    example: 'Moçambicana',
    required: false,
  })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiProperty({
    description: 'Número do documento de identidade',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  document_id?: string;

  @ApiProperty({
    description: 'Tipo do documento de identidade',
    example: 'BI',
    required: false,
  })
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
