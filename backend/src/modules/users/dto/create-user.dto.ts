import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsBoolean,
  MinLength,
  MaxLength,
  IsNumber,
  IsPositive,
  Matches,
} from 'class-validator';
import { UserType, PreferredLanguage } from '../../../entities/user.entity';

export class CreateUserDto {
  @ApiProperty({ description: 'Nome do usuário', example: 'João Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({ description: 'Email do usuário', example: 'joao@example.com' })
  @IsEmail()
  @MaxLength(150)
  email: string;

  @ApiProperty({
    description: 'Senha do usuário (mínimo 8 caracteres, deve conter maiúscula, minúscula, número e caractere especial)',
    example: 'UserSecurePass123!',
    minLength: 8,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'A senha deve conter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
  })
  password?: string;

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
    description: 'Avatar do usuário',
    example: 'avatar.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  avatar?: string;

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
    description: 'Tipo de usuário',
    enum: UserType,
    example: UserType.TOURIST,
  })
  @IsEnum(UserType)
  user_type: UserType;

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
    description: 'Se o usuário está ativo',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty({
    description: 'Nacionalidade (obrigatório para turistas)',
    example: 'Moçambicana',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationality?: string;

  @ApiProperty({
    description: 'Documento de identificação (obrigatório para turistas)',
    example: 'Passaporte: 123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  document_id?: string;

  @ApiProperty({
    description: 'Documento de identificação (obrigatório para turistas)',
    example: 'Passaporte, BI',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  document_type?: string;

  @ApiProperty({
    description: 'Interesses turísticos (máximo 3)',
    example: ['praia', 'safari', 'cultura'],
    required: false,
  })
  @IsOptional()
  tourist_interests?: any;

  @ApiProperty({
    description: 'Aceita os termos e condições',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  terms_accepted?: boolean;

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
