import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateWalletFeeSettingDto {
  @ApiProperty({
    description: 'Payment method identifier (e.g., mpesa)',
    example: 'mpesa',
  })
  @IsString()
  paymentMethod: string;

  @ApiProperty({
    description: 'Fee percentage (e.g., 3 means 3%)',
    example: 3,
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  feePercentage: number;

  @ApiProperty({
    description: 'Enable/disable this fee setting',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

