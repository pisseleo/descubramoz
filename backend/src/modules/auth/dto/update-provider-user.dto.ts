import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsEnum, MinLength, MaxLength, IsOptional, IsBoolean } from 'class-validator';
import { UserType } from '../../../entities/user.entity';

export class UpdateProviderUserDto {
  @ApiProperty({
    description: 'Nome completo do usuário',
    example: 'João Silva',
    minLength: 2,
    maxLength: 150,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @ApiProperty({
    description: 'Email do usuário',
    example: 'joao.provider@example.com',
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @ApiProperty({
    description: 'Tipo de usuário',
    enum: UserType,
    example: UserType.PROVIDER,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserType)
  user_type?: UserType;

  @ApiProperty({
    description: 'Telefone do usuário',
    example: '+258123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    description: 'Idioma preferido do usuário',
    example: 'pt',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  preferred_language?: string;

  @ApiProperty({
    description: 'ID da role a ser atribuída ao usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  role_id?: number;

  @ApiProperty({
    description: 'ID do provedor associado ao usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  provider_id?: number;

  @ApiProperty({
    description: 'Status de ativação do usuário',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty({
    description: 'Status de verificação do email',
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
  @MaxLength(150)
  last_name?: string;

  @ApiProperty({
    description: 'ID do país do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  country_id?: number;

  @ApiProperty({
    description: 'ID da província do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  province_id?: number;

  @ApiProperty({
    description: 'ID do distrito do usuário',
    example: 1,
    required: false,
  })
  @IsOptional()
  district_id?: number;

  @ApiProperty({
    description: 'NUIT do usuário',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nuit?: string;

  @ApiProperty({
    description: 'Tipo do usuário',
    example: 'individual',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiProperty({
    description: 'Avatar do usuário (URL)',
    example: 'https://example.com/avatar.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  avatar?: string;

  @ApiProperty({
    description: 'Nacionalidade do usuário',
    example: 'Moçambicana',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationality?: string;

  @ApiProperty({
    description: 'Número do documento de identificação',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  document_id?: string;

  @ApiProperty({
    description: 'Tipo de documento de identificação',
    example: 'BI',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  document_type?: string;
}