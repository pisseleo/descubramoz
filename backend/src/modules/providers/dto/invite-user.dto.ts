import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ProviderUserRole } from '../../../entities/provider-user.entity';

export class InviteUserDto {
  @ApiProperty({
    description: 'Email do usuário a ser convidado',
    example: 'usuario@exemplo.com',
  })
  @IsEmail({}, { message: 'Email deve ter um formato válido' })
  @IsNotEmpty({ message: 'Email é obrigatório' })
  email: string;

  @ApiProperty({
    description: 'Role do usuário no provedor',
    enum: ProviderUserRole,
    example: ProviderUserRole.STAFF,
  })
  @IsEnum(ProviderUserRole, {
    message: 'Role deve ser um dos valores válidos: owner, manager, staff',
  })
  @IsNotEmpty({ message: 'Role é obrigatório' })
  role: ProviderUserRole;
}