import { ApiProperty } from '@nestjs/swagger';
import { AnalyticsPeriod } from './analytics-period.dto';

export class BookingStatusSummary {
  @ApiProperty()
  confirmed: number;

  @ApiProperty()
  cancelled: number;

  @ApiProperty()
  pending: number;

  @ApiProperty()
  completed: number;
}

export class CancellationDetail {
  @ApiProperty()
  booking_id: number;

  @ApiProperty()
  cancellation_reason: string;

  @ApiProperty()
  cancelled_at: Date;
}

export class ProviderBookingSummary {
  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_bookings: number;

  @ApiProperty()
  total_revenue: number;
}

export class BookingDetail {
  @ApiProperty()
  booking_id: number;

  @ApiProperty()
  booking_code: string;

  @ApiProperty()
  user_id: number;

  @ApiProperty()
  user_name: string;

  @ApiProperty()
  user_email: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  booking_date: Date;

  @ApiProperty()
  start_date: Date;

  @ApiProperty()
  end_date: Date;

  @ApiProperty()
  total_price: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  status: string;
}

export class BookingsAnalyticsResponseDto {
  @ApiProperty()
  period: AnalyticsPeriod;

  @ApiProperty()
  start_date: string;

  @ApiProperty()
  end_date: string;

  @ApiProperty()
  total_bookings: number;

  @ApiProperty()
  total_revenue: number;

  @ApiProperty({ type: BookingStatusSummary })
  status_summary: BookingStatusSummary;

  @ApiProperty({ type: [CancellationDetail] })
  cancellations: CancellationDetail[];

  @ApiProperty({ type: [ProviderBookingSummary] })
  provider_summary: ProviderBookingSummary[];

  @ApiProperty({ type: [BookingDetail] })
  booking_details: BookingDetail[];
}

