import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { IsFlexibleDateString } from '../../../common/validators/date-string.validator';
import { BookingStatus, PaymentStatus } from '../../../entities/booking.entity';

export class BookingReportQueryDto {
  @ApiProperty({ required: false, example: '2025-01-01' })
  @IsOptional()
  @IsFlexibleDateString()
  start_date?: string;

  @ApiProperty({ required: false, example: '2025-01-31' })
  @IsOptional()
  @IsFlexibleDateString()
  end_date?: string;

  @ApiProperty({ required: false, default: 100, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(500)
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

  @ApiProperty({ required: false, example: 45 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  provider_id?: number;

  @ApiProperty({ required: false, example: 'Provider Y' })
  @IsOptional()
  @IsString()
  provider_name?: string;

  @ApiProperty({ required: false, enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  payment_status?: PaymentStatus;

  @ApiProperty({ required: false, enum: BookingStatus })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiProperty({ required: false, description: 'Search across product ID/name and provider ID/name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class BookingReportRowDto {
  @ApiProperty()
  booking_id: number;

  @ApiProperty()
  booking_code: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  payment_status: string;

  @ApiProperty({ nullable: true })
  start_date: Date | null;

  @ApiProperty({ nullable: true })
  end_date: Date | null;

  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty({ nullable: true })
  provider_user_id: number | null;

  @ApiProperty({ nullable: true })
  provider_user_name: string | null;

  @ApiProperty()
  total_product_bookings: number;

  @ApiProperty()
  total_product_cancelled_bookings: number;

  @ApiProperty({ nullable: true })
  cancellation_reason: string | null;

  @ApiProperty()
  transacted_value: number;
}
