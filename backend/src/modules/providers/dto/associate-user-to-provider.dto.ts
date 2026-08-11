import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class AssociateUserToProviderDto {
  @ApiProperty({ description: 'ID do usuário a ser associado', example: 1 })
  @IsNotEmpty({ message: 'ID do usuário é obrigatório' })
  @IsNumber({}, { message: 'ID do usuário deve ser um número' })
  userId: number;

  @ApiProperty({ description: 'Observações sobre a associação', required: false })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  notes?: string;
}