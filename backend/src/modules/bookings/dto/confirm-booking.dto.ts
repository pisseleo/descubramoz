import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Length } from 'class-validator';

export class ConfirmBookingDto {
  @ApiProperty({
    description: 'Provider notes for confirmation',
    example: 'Confirmed availability, please arrive 15 minutes early',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string;
}
