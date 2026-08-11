import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsEnum, MinLength, MaxLength, Matches, IsOptional } from 'class-validator';
import { UserType } from '../../../entities/user.entity';

export class CreateAdminUserDto {
  @ApiProperty({
    description: 'Nome completo do usuário',
    example: 'João Silva',
    minLength: 2,
    maxLength: 150,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({
    description: 'Email do usuário',
    example: 'joao.admin@example.com',
  })
  @IsEmail()
  @MaxLength(150)
  email: string;

  @ApiProperty({
    description: 'Senha do usuário (mínimo 8 caracteres, deve conter maiúscula, minúscula, número e caractere especial)',
    example: 'AdminSecurePass123!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'A senha deve conter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
  })
  password: string;

  @ApiProperty({
    description: 'Tipo de usuário administrativo',
    enum: [UserType.ADMIN, UserType.CONTENT_MANAGER],
    example: UserType.ADMIN,
  })
  @IsEnum([UserType.ADMIN, UserType.CONTENT_MANAGER])
  user_type: UserType;

  @ApiProperty({
    description: 'ID da solicitação de acesso aprovada',
    example: 1,
  })
  @IsOptional()
  access_request_id?: number;

  @ApiProperty({
    description: 'ID da role a ser atribuída ao usuário',
    example: 1,
  })
  @IsOptional()
  role_id?: number;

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
    description: 'Avatar do usuário (URL)',
    example: 'https://example.com/avatar.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  avatar?: string;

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
}
