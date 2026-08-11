import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsNumber, IsPositive } from 'class-validator';
import { PaymentMethodEnum } from './process-payment.dto';

export class PaymentInfoDto {
  @ApiProperty({
    description: 'Método de pagamento',
    example: 'mpesa',
    enum: PaymentMethodEnum,
  })
  @IsEnum(PaymentMethodEnum)
  method: PaymentMethodEnum;

  @ApiProperty({
    description: 'Telefone do cliente (para pagamentos móveis)',
    example: '258843330333',
    required: false,
  })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({
    description: 'Valor do pagamento (opcional — pode assumir o total da reserva)',
    example: 2500,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  amount?: number;

  @ApiProperty({
    description: 'Moeda (opcional — pode assumir a moeda da reserva)',
    example: 'MZN',
    required: false,
  })
  @IsOptional()
  @IsString()
  currency?: string;
}
