import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsEnum, IsPositive, Matches } from 'class-validator';

export enum PaymentMethodEnum {
  MPESA = 'mpesa',
  EMOLA = 'emola',
}

export class ProcessPaymentDto {
  @ApiProperty({
    description: 'ID da reserva',
    example: 1,
  })
  @IsNumber()
  @IsPositive()
  bookingId: number;

  @ApiProperty({
    description: 'Método de pagamento',
    enum: PaymentMethodEnum,
    example: PaymentMethodEnum.MPESA,
  })
  @IsEnum(PaymentMethodEnum)
  paymentMethod: PaymentMethodEnum;

  @ApiProperty({
    description: 'Valor do pagamento',
    example: 2500.00,
  })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({
    description: 'Taxa calculada',
    example: 75.0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  fee?: number;

  @ApiProperty({
    description: 'Total a processar (amount + fee)',
    example: 2575.0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  total?: number;

  @ApiProperty({
    description: 'Moeda',
    example: 'MZN',
    required: false,
  })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({
    description: 'Número de telefone do cliente (formato: 258XXXXXXXXX)',
    example: '258843330333',
  })
  @IsString()
  @Matches(/^258\d{9}$/, {
    message: 'Phone number must be in format 258XXXXXXXXX',
  })
  customerPhone: string;

  @ApiProperty({
    description: 'Descrição do pagamento',
    example: 'Pagamento para reserva de safari',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}
