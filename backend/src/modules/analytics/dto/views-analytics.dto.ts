import { ApiProperty } from '@nestjs/swagger';
import { AnalyticsPeriodDto, AnalyticsPeriod } from './analytics-period.dto';

export class ProductViewDetail {
  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_views: number;

  @ApiProperty()
  total_bookings: number;
}

export class UserViewProfile {
  @ApiProperty()
  user_id: number;

  @ApiProperty()
  user_name: string;

  @ApiProperty()
  user_email: string;

  @ApiProperty()
  country_id: number;

  @ApiProperty()
  country_name: string;

  @ApiProperty()
  country_flag: string;

  @ApiProperty()
  total_views: number;
}

export class TopProduct {
  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_views: number;
}

export class TopProvider {
  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_views: number;
}

export class ViewsAnalyticsResponseDto {
  @ApiProperty()
  period: AnalyticsPeriod;

  @ApiProperty()
  start_date: string;

  @ApiProperty()
  end_date: string;

  @ApiProperty()
  total_views: number;

  @ApiProperty({ type: [ProductViewDetail] })
  product_views: ProductViewDetail[];

  @ApiProperty({ type: [UserViewProfile] })
  user_profiles: UserViewProfile[];

  @ApiProperty({ type: [TopProduct] })
  top_10_most_viewed: TopProduct[];

  @ApiProperty({ type: [TopProduct] })
  top_10_least_viewed: TopProduct[];

  @ApiProperty({ type: [TopProvider] })
  top_10_providers_by_views: TopProvider[];
}

