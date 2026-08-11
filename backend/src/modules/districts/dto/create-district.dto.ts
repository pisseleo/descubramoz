import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, IsBoolean, Min, Length } from 'class-validator';

export class CreateDistrictDto {
  @ApiProperty({ description: 'ID da província', example: 1 })
  @IsNumber()
  @Min(1)
  province_id: number;

  @ApiProperty({ description: 'Nome do distrito', example: 'Maputo' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Se o distrito está ativo',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
