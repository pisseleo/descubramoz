import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsString,
  IsOptional,
  IsBoolean,
  IsPositive,
  Min,
  Max,
  IsObject,
  Length, 
  ValidateNested,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentInfoDto } from '../../payments/dto/payment-info.dto';
import { MozambiqueDate } from '../../../common/decorators/mozambique-date.decorator';
import { IsFlexibleDateString } from '../../../common/validators/date-string.validator';

export class CreateBookingDto {
  @ApiProperty({ description: 'Product ID', example: 1 })
  @IsNumber()
  @IsPositive()
  produto_id: number;

  @ApiProperty({
    description: 'Availability ID (optional)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  availability_id?: number;

  @ApiProperty({ description: 'Booking date', example: '2025-01-15' })
  @IsFlexibleDateString()
  booking_date: string;

  @ApiProperty({ description: 'Start date (optional)', example: '2025-01-15', required: false })
  @IsOptional()
  @IsFlexibleDateString()
  start_date?: string;

  @ApiProperty({ description: 'End date (optional)', example: '2025-01-17', required: false })
  @IsOptional()
  @IsFlexibleDateString()
  end_date?: string;

  @ApiProperty({
    description: 'Start time',
    example: '09:00',
    required: false,
  })
  @IsOptional()
  @IsString()
  start_time?: string;

  @ApiProperty({
    description: 'End time',
    example: '17:00',
    required: false,
  })
  @IsOptional()
  @IsString()
  end_time?: string;

  @ApiProperty({ description: 'Total number of people', example: 2 })
  @IsNumber()
  @IsPositive()
  @Max(50)
  number_of_people: number;

  @ApiProperty({
    description: 'Number of adults',
    example: 2,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  adults_count?: number;

  @ApiProperty({
    description: 'Number of children',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  children_count?: number;

  @ApiProperty({
    description: 'Additional services/extras',
    example: '{"guide": true, "meals": false}',
    required: false,
  })
  @IsOptional()
  @IsObject()
  extras?: any;

  @ApiProperty({
    description: 'Special requests',
    example: 'Vegetarian meals required',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  special_requests?: string;

  @ApiProperty({ description: 'Total price', example: 2500.0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  total_price?: number;

  @ApiProperty({ description: 'Currency', example: 'MZN', required: false })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiProperty({
    description: 'Whether payment is required',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  requires_payment?: boolean;

  @ApiProperty({
    description: 'Internal notes',
    example: 'VIP customer',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  internal_notes?: string;

  @ApiProperty({
    description: 'Informações de pagamento (obrigatório se requires_payment for true)',
    type: PaymentInfoDto,
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentInfoDto)
  payment_info?: PaymentInfoDto;
}
