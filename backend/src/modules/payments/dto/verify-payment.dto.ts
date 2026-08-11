import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsEnum } from 'class-validator';

export enum PaymentMethodEnum {
  MPESA = 'mpesa',
  EMOLA = 'emola',
}

export class VerifyPaymentDto {
  @ApiProperty({
    description: 'ID do pagamento',
    example: 1,
  })
  @IsNumber()
  paymentId: number;

  @ApiProperty({
    description: 'Método de pagamento (opcional, será usado o método do pagamento se não fornecido)',
    enum: PaymentMethodEnum,
    example: PaymentMethodEnum.MPESA,
    required: false,
  })
  @IsOptional()
  @IsEnum(PaymentMethodEnum)
  paymentMethod?: PaymentMethodEnum;
}