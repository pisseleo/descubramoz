import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min, IsString } from 'class-validator';
import { IsFlexibleDateString } from '../../../common/validators/date-string.validator';

export class RevenueReportQueryDto {
  @ApiProperty({ required: false, example: '2025-01-01' })
  @IsOptional()
  @IsFlexibleDateString()
  start_date?: string;

  @ApiProperty({ required: false, example: '2025-01-31' })
  @IsOptional()
  @IsFlexibleDateString()
  end_date?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  provider_id?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  provider_name?: string;

  @ApiProperty({ required: false, default: 100, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
  limit?: number;

  @ApiProperty({ required: false, description: 'Search across provider ID/name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class RevenueReportRowDto {
  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty({ nullable: true })
  provider_user_id: number | null;

  @ApiProperty({ nullable: true })
  provider_user_name: string | null;

  @ApiProperty()
  accumulated_revenue: number;

  @ApiProperty()
  commission_percentage: number;

  @ApiProperty()
  commission_value: number;

  @ApiProperty()
  net_revenue: number;

  @ApiProperty()
  total_bookings: number;
}
