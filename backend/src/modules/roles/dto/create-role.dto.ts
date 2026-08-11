import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Length } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ description: 'Tipo do role', example: 'Admin' })
  @IsString()
  @Length(2, 100)
  type: string;

  @ApiProperty({
    description: 'Designação do role',
    example: 'Administrador do sistema',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  designation?: string;
}
