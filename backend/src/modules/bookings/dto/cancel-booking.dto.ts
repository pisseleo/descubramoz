import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Length } from 'class-validator';

export class CancelBookingDto {
  @ApiProperty({
    description: 'Reason for cancellation',
    example: 'Change of plans',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  reason?: string;
}
