import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsEnum,
  MinLength,
  MaxLength,
  IsBoolean,
  IsEmail,
} from 'class-validator';
import { PreferredLanguage } from '../../../entities/user.entity';

export class UpdateUserProfileDto {
  @ApiProperty({
    description: 'Nome completo do usuário',
    example: 'João Silva',
    required: false,
    minLength: 2,
    maxLength: 150,
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @ApiProperty({
    description: 'Email do usuário',
    example: 'joao@example.com',
    required: false,
  })
  @IsOptional()
  @IsEmail({}, { message: 'Email deve ter um formato válido' })
  @MaxLength(150)
  email?: string;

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
    description: 'Nacionalidade',
    example: 'Moçambicana',
    required: false,
  })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiProperty({
    description: 'id Documento de identificação',
    example: 'Passaporte: 123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  document_id?: string;

  @ApiProperty({
    description: 'tipo Documento de identificação',
    example: 'Passaporte: BI',
    required: false,
  })
  @IsOptional()
  @IsString()
  document_type?: string;

  @ApiProperty({
    description: 'Interesses turísticos',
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
