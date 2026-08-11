import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateCommissionDto {
  @ApiProperty({
    description: 'Taxa de comissão em percentagem (ex: 8.00 = 8%)',
    example: 8.0,
    minimum: 0,
    maximum: 100,
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  commission_rate: number;

  @ApiProperty({
    description: 'Notas sobre a comissão',
    example: 'Taxa padrão aplicada',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

