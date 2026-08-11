import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsEnum,
  IsNumber,
  IsArray,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { BookingStatus, PaymentStatus } from '../../../entities/booking.entity';
import { MozambiqueDate } from '../../../common/decorators/mozambique-date.decorator';
import { IsFlexibleDateString } from '../../../common/validators/date-string.validator';

export class BookingFilterDto {
  @ApiProperty({
    description: 'Filter by booking status',
    enum: BookingStatus,
    required: false,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(BookingStatus, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  status?: BookingStatus[];

  @ApiProperty({
    description: 'Filter by payment status',
    enum: PaymentStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  payment_status?: PaymentStatus;

  @ApiProperty({
    description: 'Filter by user ID',
    example: 1,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  user_id?: number;

  @ApiProperty({
    description: 'Filter by product ID',
    example: 1,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  produto_id?: number;

  @ApiProperty({
    description: 'Filter from date',
    example: '2025-01-01',
    required: false,
  })
  @IsOptional()
  @IsFlexibleDateString({
    message: 'date_from must be a valid date string (YYYY-MM-DD or ISO 8601)',
  })
  date_from?: string;

  @ApiProperty({
    description: 'Filter to date',
    example: '2025-12-31',
    required: false,
  })
  @IsOptional()
  @IsFlexibleDateString({
    message: 'date_to must be a valid date string (YYYY-MM-DD or ISO 8601)',
  })
  date_to?: string;

  @ApiProperty({
    description: 'Page number',
    example: 1,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiProperty({
    description: 'Items per page',
    example: 10,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
