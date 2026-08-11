import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, IsBoolean, Min, Length } from 'class-validator';

export class CreateCityDto {
  @ApiProperty({ description: 'ID do distrito', example: 1 })
  @IsNumber()
  @Min(1)
  district_id: number;

  @ApiProperty({ description: 'Nome da cidade', example: 'Maputo' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Se a cidade está ativa',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
