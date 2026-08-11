import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AssignRoleToUserDto {
  @ApiProperty({
    description: 'ID do usuário',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID do usuário é obrigatório' })
  @IsNumber({}, { message: 'ID do usuário deve ser um número' })
  userId: number;

  @ApiProperty({
    description: 'ID do role',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID do role é obrigatório' })
  @IsNumber({}, { message: 'ID do role deve ser um número' })
  roleId: number;

  @ApiProperty({
    description: 'Observações sobre a atribuição do role',
    example: 'Role atribuído para gerenciar sistema',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  notes?: string;
}