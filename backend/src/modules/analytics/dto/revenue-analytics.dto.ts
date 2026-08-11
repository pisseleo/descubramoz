import { ApiProperty } from '@nestjs/swagger';
import { AnalyticsPeriod } from './analytics-period.dto';

export class ProviderRevenue {
  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_revenue: number;

  @ApiProperty()
  commission_rate: number;

  @ApiProperty()
  commission_amount: number;
}

export class UserSpending {
  @ApiProperty()
  user_id: number;

  @ApiProperty()
  user_name: string;

  @ApiProperty()
  user_email: string;

  @ApiProperty()
  total_spent: number;

  @ApiProperty()
  total_bookings: number;
}

export class CommissionDetail {
  @ApiProperty()
  booking_id: number;

  @ApiProperty()
  booking_code: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  booking_amount: number;

  @ApiProperty()
  commission_rate: number;

  @ApiProperty()
  commission_amount: number;
}

export class RevenueAnalyticsResponseDto {
  @ApiProperty()
  period: AnalyticsPeriod;

  @ApiProperty()
  start_date: string;

  @ApiProperty()
  end_date: string;

  @ApiProperty()
  total_revenue: number;

  @ApiProperty({ type: [ProviderRevenue] })
  provider_revenues: ProviderRevenue[];

  @ApiProperty({ type: [UserSpending] })
  user_spendings: UserSpending[];

  @ApiProperty()
  total_commissions: number;

  @ApiProperty({ type: [CommissionDetail] })
  commission_details: CommissionDetail[];

  @ApiProperty({ type: [ProviderRevenue] })
  provider_commissions_due: ProviderRevenue[];
}

