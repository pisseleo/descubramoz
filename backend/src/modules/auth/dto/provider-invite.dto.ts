import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNumber, IsString, IsOptional } from 'class-validator';

export class CreateProviderInviteDto {
  @ApiProperty({ 
    description: 'Email do usuário a ser convidado',
    example: 'usuario@exemplo.com'
  })
  @IsEmail()
  email: string;

  @ApiProperty({ 
    description: 'Nome do usuário a ser convidado',
    example: 'João Silva'
  })
  @IsString()
  name: string;

  @ApiProperty({ 
    description: 'ID do provider',
    example: 1
  })
  @IsNumber()
  provider_id: number;

  @ApiProperty({ 
    description: 'ID da role no provider',
    example: 2
  })
  @IsNumber()
  role_id: number;

  @ApiProperty({ 
    description: 'Mensagem personalizada do convite',
    required: false,
    example: 'Gostaríamos de convidá-lo para fazer parte da nossa equipe.'
  })
  @IsOptional()
  @IsString()
  message?: string;
}

export class AcceptProviderInviteDto {
  @ApiProperty({ 
    description: 'Token do convite',
    example: 'abc123def456'
  })
  @IsString()
  invite_token: string;

  @ApiProperty({ 
    description: 'Senha do usuário (se for novo usuário)',
    required: false
  })
  @IsOptional()
  @IsString()
  password?: string;
}

export class ProviderInviteResponseDto {
  @ApiProperty({ description: 'ID do convite' })
  id: number;

  @ApiProperty({ description: 'Email do convidado' })
  email: string;

  @ApiProperty({ description: 'Nome do convidado' })
  name: string;

  @ApiProperty({ description: 'ID do provider' })
  provider_id: number;

  @ApiProperty({ description: 'Nome do provider' })
  provider_name: string;

  @ApiProperty({ description: 'ID da role', nullable: true })
  role_id: number | null;

  @ApiProperty({ description: 'Nome da role' })
  role_name: string;

  @ApiProperty({ description: 'Se o convite foi aceito' })
  is_accepted: boolean;

  @ApiProperty({ description: 'Data do convite' })
  invited_at: Date;

  @ApiProperty({ description: 'Data de aceitação (se aceito)' })
  accepted_at?: Date;

  @ApiProperty({ description: 'Token do convite' })
  invite_token: string;
}
