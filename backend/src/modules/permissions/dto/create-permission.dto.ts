import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Length } from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({
    description: 'Nome da permissão',
    example: 'create_attraction',
  })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Descrição da permissão',
    example: 'Permite criar atrações',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;
}
