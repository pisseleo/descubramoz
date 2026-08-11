import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsNumber, ArrayMinSize } from 'class-validator';

export class UpdateRolePermissionsDto {
  @ApiProperty({
    description: 'Array de IDs das permissões a serem atribuídas ao role',
    example: [1, 2, 3, 4],
    type: [Number],
  })
  @IsArray({ message: 'permissions deve ser um array' })
  @IsNotEmpty({ message: 'permissions não pode estar vazio' })
  @ArrayMinSize(1, { message: 'Pelo menos uma permissão deve ser fornecida' })
  @IsNumber({}, { each: true, message: 'Cada permissão deve ser um número válido' })
  permissions: number[];
}