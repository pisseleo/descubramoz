import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum, IsBoolean, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { UserType } from '../../../entities/user.entity';

export class UserSelectionDto {
  @ApiProperty({ description: 'ID do usuário', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome do usuário', example: 'João Silva' })
  name: string;

  @ApiProperty({ description: 'Email do usuário', example: 'joao@example.com' })
  email: string;

  @ApiProperty({ description: 'Tipo de usuário', enum: UserType, example: UserType.PROVIDER })
  user_type: UserType;

  @ApiProperty({ description: 'Telefone do usuário', example: '+258123456789' })
  phone?: string;

  @ApiProperty({ description: 'Se o usuário está ativo', example: true })
  is_active: boolean;

  @ApiProperty({ description: 'Se o email foi verificado', example: true })
  email_verified: boolean;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-15T10:30:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Se o usuário já possui um provider', example: false })
  has_provider: boolean;

  @ApiProperty({ description: 'ID do provider existente (se houver)', example: null })
  existing_provider_id?: number | null;
}

export class UserSelectionFilterDto {
  @ApiProperty({ 
    description: 'Termo de pesquisa (nome ou email)', 
    example: 'joao',
    required: false 
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ 
    description: 'Número da página', 
    example: 1,
    required: false 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiProperty({ 
    description: 'Resultados por página', 
    example: 10,
    required: false 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiProperty({ 
    description: 'Filtrar por tipo de usuário', 
    enum: UserType,
    example: UserType.PROVIDER,
    required: false 
  })
  @IsOptional()
  @IsEnum(UserType)
  user_type?: UserType;

  @ApiProperty({ 
    description: 'Filtrar apenas usuários sem provider', 
    example: true,
    required: false 
  })
  @IsOptional()
  @IsBoolean()
  without_provider?: boolean;

  @ApiProperty({ 
    description: 'Filtrar apenas usuários ativos', 
    example: true,
    required: false 
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
