export class CreateFeedbackDto {
  orderId?: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  rating: number;
  comment?: string;
  category: 'food' | 'service' | 'ambience' | 'overall';
  isPublic?: boolean;
}

export class FeedbackResponseDto {
  id: string;
  orderId: string | null;
  customerName: string;
  customerPhone: string | null;
  rating: number;
  comment: string | null;
  sentiment: string;
  sentimentScore: number;
  category: string;
  isPublic: boolean;
  createdAt: Date;
}

export class FeedbackStatsDto {
  totalFeedback: number;
  averageRating: number;
  ratingDistribution: Record<string, number>;
  sentimentDistribution: Record<string, number>;
  categoryDistribution: Record<string, number>;
  recentFeedback: FeedbackResponseDto[];
}
