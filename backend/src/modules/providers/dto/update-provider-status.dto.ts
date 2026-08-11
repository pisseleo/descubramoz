import { IsBoolean, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateProviderStatusDto {
  @ApiProperty({
    description: 'Status de ativação do provider',
    example: true,
    type: Boolean,
  })
  @IsBoolean({ message: 'is_active deve ser um valor booleano' })
  @IsNotEmpty({ message: 'is_active é obrigatório' })
  is_active: boolean;
}