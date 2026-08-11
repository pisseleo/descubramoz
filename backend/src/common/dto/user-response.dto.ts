import { ApiProperty } from '@nestjs/swagger';
import { UserType } from '../../entities/user.entity';

export class UserResponseDto {
  @ApiProperty({ description: 'ID do usuário', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome do usuário', example: 'João Silva' })
  name: string;

  @ApiProperty({ description: 'Email do usuário', example: 'joao@example.com' })
  email: string;

  @ApiProperty({ description: 'Telefone do usuário', example: '+258123456789', nullable: true })
  phone?: string;

  @ApiProperty({ description: 'Avatar do usuário', example: 'avatar.jpg', nullable: true })
  avatar?: string;

  @ApiProperty({ description: 'Tipo de usuário', enum: UserType, example: UserType.TOURIST })
  user_type: UserType;

  @ApiProperty({ description: 'Se o usuário está ativo', example: true })
  is_active: boolean;

  @ApiProperty({ description: 'Se o email foi verificado', example: true })
  email_verified: boolean;

  @ApiProperty({ description: 'Data de criação', example: '2024-01-15T10:30:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Data de atualização', example: '2024-01-15T10:30:00Z' })
  updated_at: Date;

}

export class UserBasicResponseDto {
  @ApiProperty({ description: 'ID do usuário', example: 1 })
  id: number;

  @ApiProperty({ description: 'Nome do usuário', example: 'João Silva' })
  name: string;

  @ApiProperty({ description: 'Email do usuário', example: 'joao@example.com' })
  email: string;

  @ApiProperty({ description: 'Avatar do usuário', example: 'avatar.jpg', nullable: true })
  avatar?: string;
}