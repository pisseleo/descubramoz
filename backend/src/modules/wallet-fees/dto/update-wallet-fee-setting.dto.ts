import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateWalletFeeSettingDto {
  @ApiPropertyOptional({
    description: 'Payment method identifier (e.g., mpesa)',
    example: 'mpesa',
  })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({
    description: 'Fee percentage (e.g., 3 means 3%)',
    example: 3,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  feePercentage?: number;

  @ApiPropertyOptional({
    description: 'Enable/disable this fee setting',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

