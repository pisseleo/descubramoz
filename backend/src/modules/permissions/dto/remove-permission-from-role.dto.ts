import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsNotEmpty } from 'class-validator';

export class RemovePermissionFromRoleDto {
  @ApiProperty({
    description: 'ID do role',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID do role é obrigatório' })
  @IsNumber({}, { message: 'ID do role deve ser um número' })
  roleId: number;

  @ApiProperty({
    description: 'ID da permission',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID da permission é obrigatório' })
  @IsNumber({}, { message: 'ID da permission deve ser um número' })
  permissionId: number;
}