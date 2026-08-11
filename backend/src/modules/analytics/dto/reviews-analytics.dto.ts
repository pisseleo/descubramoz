import { ApiProperty } from '@nestjs/swagger';
import { AnalyticsPeriod } from './analytics-period.dto';

export class ProviderReviewSummary {
  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_reviews: number;

  @ApiProperty()
  average_rating: number;
}

export class ProductReviewSummary {
  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  total_reviews: number;

  @ApiProperty()
  average_rating: number;
}

export class ReviewFeedback {
  @ApiProperty()
  review_id: number;

  @ApiProperty()
  user_id: number;

  @ApiProperty()
  user_name: string;

  @ApiProperty()
  provider_id: number;

  @ApiProperty()
  provider_name: string;

  @ApiProperty()
  produto_id: number;

  @ApiProperty()
  produto_name: string;

  @ApiProperty()
  rating: number;

  @ApiProperty()
  title: string;

  @ApiProperty()
  comment: string;

  @ApiProperty()
  created_at: Date;
}

export class ReviewsAnalyticsResponseDto {
  @ApiProperty()
  period: AnalyticsPeriod;

  @ApiProperty()
  start_date: string;

  @ApiProperty()
  end_date: string;

  @ApiProperty({ type: [ProviderReviewSummary] })
  provider_summaries: ProviderReviewSummary[];

  @ApiProperty({ type: [ReviewFeedback] })
  feedbacks: ReviewFeedback[];

  @ApiProperty({ type: [ProductReviewSummary] })
  product_summaries: ProductReviewSummary[];
}

