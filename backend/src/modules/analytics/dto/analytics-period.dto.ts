import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export enum AnalyticsPeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  QUARTERLY = 'quarterly',
  SEMIANNUAL = 'semiannual',
  ANNUAL = 'annual',
  CUSTOM = 'custom',
}

export class AnalyticsPeriodDto {
  @ApiProperty({
    description: 'Período de análise',
    enum: AnalyticsPeriod,
    example: AnalyticsPeriod.WEEKLY,
  })
  @IsEnum(AnalyticsPeriod)
  period: AnalyticsPeriod;

  @ApiProperty({
    description: 'Data de início (obrigatório se period = custom)',
    example: '2024-01-01',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiProperty({
    description: 'Data de fim (obrigatório se period = custom)',
    example: '2024-12-31',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  end_date?: string;
}

