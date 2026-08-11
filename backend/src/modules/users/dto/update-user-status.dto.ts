import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({
    description: 'Status do usuário (ativo/inativo)',
    example: true,
  })
  @IsBoolean()
  is_active: boolean;
}