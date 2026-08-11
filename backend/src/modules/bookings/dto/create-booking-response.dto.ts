import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus, PaymentStatus } from '../../../entities/booking.entity';

export class CreateBookingResponseDto {
  @ApiProperty({ description: 'ID da reserva', example: 1 })
  id: number;

  @ApiProperty({ description: 'Código único da reserva', example: 'BK20240215001' })
  booking_code: string;

  @ApiProperty({ description: 'Status da reserva', enum: BookingStatus, example: BookingStatus.PENDING })
  status: BookingStatus;

  @ApiProperty({ description: 'Status do pagamento', enum: PaymentStatus, example: PaymentStatus.PENDING })
  payment_status: PaymentStatus;

  @ApiProperty({ description: 'Data da reserva', example: '2024-02-15' })
  booking_date: string;

  @ApiProperty({ description: 'Data de início', example: '2024-02-15', required: false })
  start_date?: string;

  @ApiProperty({ description: 'Data de fim', example: '2024-02-17', required: false })
  end_date?: string;

  @ApiProperty({ description: 'Hora de início', example: '09:00', required: false })
  start_time?: string;

  @ApiProperty({ description: 'Hora de fim', example: '17:00', required: false })
  end_time?: string;

  @ApiProperty({ description: 'Número de pessoas', example: 2 })
  number_of_people: number;

  @ApiProperty({ description: 'Número de adultos', example: 2, required: false })
  adults_count?: number;

  @ApiProperty({ description: 'Número de crianças', example: 0, required: false })
  children_count?: number;

  @ApiProperty({ description: 'Preço total', example: 1500.00 })
  total_price: number;

  @ApiProperty({ description: 'Moeda', example: 'MZN' })
  currency: string;

  @ApiProperty({ description: 'Taxa de cancelamento', example: 150.00 })
  cancellation_fee: number;

  @ApiProperty({ description: 'Solicitações especiais', example: 'Preciso de transporte do hotel', required: false })
  special_requests?: string;

  @ApiProperty({ description: 'Extras adicionais', example: { guide: true, meals: false }, required: false })
  extras?: any;

  @ApiProperty({ description: 'Data de criação', example: '2024-02-15T10:30:00Z' })
  created_at: Date;

  @ApiProperty({ description: 'Informações do produto' })
  produto: {
    id: number;
    name: string;
    description: string;
    average_price: number;
    provider: {
      id: number;
      company_name: string;
      phone: string;
      email: string;
    };
    media?: Array<{
      id: number;
      file_path: string;
      media_type: string;
    }>;
  };

  @ApiProperty({ description: 'Informações do usuário' })
  user: {
    id: number;
    name: string;
    email: string;
    phone: string;
  };

  @ApiProperty({ description: 'Mensagem de sucesso', example: 'Reserva criada com sucesso' })
  message: string;
}
