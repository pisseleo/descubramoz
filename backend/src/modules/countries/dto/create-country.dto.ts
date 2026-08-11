import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, Length } from 'class-validator';

export class CreateCountryDto {
  @ApiProperty({ description: 'Nome do país', example: 'Moçambique' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({ description: 'Código do país', example: 'MZ' })
  @IsString()
  @Length(2, 3)
  code: string;

  @ApiProperty({
    description: 'Se o país está ativo',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
