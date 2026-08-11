import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsNumber, Min, Max, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { IsFlexibleDateString } from '../../../common/validators/date-string.validator';

export enum ProdutoViewsReportMode {
  PERIOD = 'period',
  TOP_10_MOST = 'top10_most',
  TOP_10_LEAST = 'top10_least',
  TOP_10_PROVIDERS = 'top10_providers',
}

export class ProdutoViewsReportQueryDto {
  @ApiProperty({
    required: false,
    enum: ProdutoViewsReportMode,
    default: ProdutoViewsReportMode.PERIOD,
  })
  @IsOptional()
  @IsEnum(ProdutoViewsReportMode)
  mode?: ProdutoViewsReportMode;

  @ApiProperty({ required: false, example: '2025-01-01' })
  @IsOptional()
  @IsFlexibleDateString()
  start_date?: string;

  @ApiProperty({ required: false, example: '2025-01-31' })
  @IsOptional()
  @IsFlexibleDateString()
  end_date?: string;

  @ApiProperty({ required: false, default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({ required: false, example: 123 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  produto_id?: number;

  @ApiProperty({ required: false, example: 'Passeio' })
  @IsOptional()
  @IsString()
  produto_name?: string;

  @ApiProperty({ required: false, example: 9 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  provider_user_id?: number;

  @ApiProperty({ required: false, example: 'João' })
  @IsOptional()
  @IsString()
  provider_user_name?: string;

  @ApiProperty({ required: false, description: 'Search across product ID/name and provider user ID/name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class ProdutoViewsReportRowDto {
  @ApiProperty({ nullable: true })
  produto_id: number | null;

  @ApiProperty({ nullable: true })
  produto_name: string | null;

  @ApiProperty()
  provider_id: number;

  @ApiProperty({ nullable: true })
  provider_user_id: number | null;

  @ApiProperty({ nullable: true })
  provider_user_name: string | null;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_views: number;
}
