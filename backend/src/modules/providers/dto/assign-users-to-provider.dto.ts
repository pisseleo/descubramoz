import { IsNotEmpty, IsNumber, IsArray, ValidateNested, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UserAssignmentDto {
  @ApiProperty({
    description: 'ID do usuário a ser associado',
    example: 1,
  })
  @IsNotEmpty({ message: 'ID do usuário é obrigatório' })
  @IsNumber({}, { message: 'ID do usuário deve ser um número' })
  userId: number;

  @ApiProperty({
    description: 'Observações sobre a associação',
    example: 'Responsável pelo atendimento ao cliente',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Observações devem ser uma string' })
  notes?: string;
}

export class AssignUsersToProviderDto {
  @ApiProperty({
    description: 'Lista de usuários a serem associados ao provedor',
    type: [UserAssignmentDto],
  })
  @IsArray({ message: 'Usuários deve ser um array' })
  @ValidateNested({ each: true })
  @Type(() => UserAssignmentDto)
  users: UserAssignmentDto[];
}