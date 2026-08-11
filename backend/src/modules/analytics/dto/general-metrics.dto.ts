import { ApiProperty } from '@nestjs/swagger';
import { AnalyticsPeriod } from './analytics-period.dto';

export class ConversionRate {
  @ApiProperty()
  total_views: number;

  @ApiProperty()
  total_bookings: number;

  @ApiProperty()
  conversion_rate: number;
}

export class TrafficSourceData {
  @ApiProperty()
  source: string;

  @ApiProperty()
  total_sessions: number;

  @ApiProperty()
  percentage: number;
}

export class BounceRate {
  @ApiProperty()
  total_sessions: number;

  @ApiProperty()
  bounced_sessions: number;

  @ApiProperty()
  bounce_rate: number;
}

export class UserExperience {
  @ApiProperty()
  average_rating: number;

  @ApiProperty()
  total_reviews: number;

  @ApiProperty()
  recommendation_rate: number;
}

export class GeneralMetricsResponseDto {
  @ApiProperty()
  period: AnalyticsPeriod;

  @ApiProperty()
  start_date: string;

  @ApiProperty()
  end_date: string;

  @ApiProperty({ type: ConversionRate })
  conversion_rate: ConversionRate;

  @ApiProperty()
  total_visits: number;

  @ApiProperty({ type: [TrafficSourceData] })
  traffic_sources: TrafficSourceData[];

  @ApiProperty({ type: BounceRate })
  bounce_rate: BounceRate;

  @ApiProperty({ type: UserExperience })
  user_experience: UserExperience;
}

