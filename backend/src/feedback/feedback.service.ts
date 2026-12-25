import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Feedback, FeedbackRating, FeedbackSentiment, FeedbackCategory } from './feedback.entity';
import { CreateFeedbackDto, FeedbackResponseDto, FeedbackStatsDto } from './feedback.dto';

const POSITIVE_WORDS = [
  'good', 'great', 'excellent', 'amazing', 'delicious', 'tasty', 'love', 'love it',
  'best', 'awesome', 'fantastic', 'wonderful', 'perfect', 'fresh', 'quick', 'fast',
  'friendly', 'helpful', 'recommend', 'impressed', 'satisfied', 'happy', 'joy',
];

const NEGATIVE_WORDS = [
  'bad', 'terrible', 'awful', 'horrible', 'disgusting', 'bland', 'cold', 'slow',
  'rude', 'expensive', 'overpriced', 'dirty', 'unclean', 'disappointed', 'worst',
  'hate', 'never again', 'avoid', 'tasteless', 'stale', 'burnt', 'salty', 'spicy',
];

const NEGATION_WORDS = ['not', 'no', 'never', 'none', 'neither', 'nor', 'without'];

export function analyzeSentiment(text: string): { sentiment: FeedbackSentiment; score: number } {
  if (!text || text.trim().length === 0) {
    return { sentiment: FeedbackSentiment.NEUTRAL, score: 0 };
  }

  const words = text.toLowerCase()
    .replace(/[.,!?;:()\"'\[\]{}]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let score = 0;
  let negation = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];

    if (NEGATION_WORDS.includes(word)) {
      negation = !negation;
      continue;
    }

    let wordScore = 0;
    if (POSITIVE_WORDS.includes(word)) wordScore = 1;
    if (NEGATIVE_WORDS.includes(word)) wordScore = -1;

    if (negation) wordScore = -wordScore;
    negation = false;

    score += wordScore;
  }

  const maxPossible = words.length;
  const normalizedScore = maxPossible > 0 ? score / maxPossible : 0;

  let sentiment: FeedbackSentiment;
  if (normalizedScore > 0.15) sentiment = FeedbackSentiment.POSITIVE;
  else if (normalizedScore < -0.15) sentiment = FeedbackSentiment.NEGATIVE;
  else sentiment = FeedbackSentiment.NEUTRAL;

  return { sentiment, score: Math.round(normalizedScore * 100) / 100 };
}

@Injectable()
export class FeedbackService {
  constructor(
    @InjectRepository(Feedback)
    private readonly feedbackRepo: Repository<Feedback>,
  ) {}

  async create(dto: CreateFeedbackDto): Promise<FeedbackResponseDto> {
    let sentiment: FeedbackSentiment = FeedbackSentiment.NEUTRAL;
    let score = 0;

    if (dto.comment && dto.comment.trim().length > 0) {
      const result = analyzeSentiment(dto.comment);
      sentiment = result.sentiment;
      score = result.score;
    } else {
      // Infer sentiment from rating if no comment
      if (dto.rating >= 4) sentiment = FeedbackSentiment.POSITIVE;
      else if (dto.rating <= 2) sentiment = FeedbackSentiment.NEGATIVE;
      else sentiment = FeedbackSentiment.NEUTRAL;
      score = (dto.rating - 3) / 2;
    }

    const feedback = this.feedbackRepo.create({
      orderId: dto.orderId ?? null,
      customerId: dto.customerId ?? null,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone ?? null,
      rating: dto.rating as FeedbackRating,
      comment: dto.comment ?? null,
      sentiment,
      sentimentScore: score,
      category: dto.category as FeedbackCategory,
      isPublic: dto.isPublic ?? true,
    });

    const saved = await this.feedbackRepo.save(feedback);
    return this.mapToDto(saved);
  }

  async getAll(filters?: {
    branchId?: string;
    sentiment?: FeedbackSentiment;
    rating?: number;
    category?: FeedbackCategory;
    isPublic?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ data: FeedbackResponseDto[]; total: number }> {
    const where: Record<string, any> = {};
    if (filters?.sentiment) where.sentiment = filters.sentiment;
    if (filters?.rating) where.rating = filters.rating;
    if (filters?.category) where.category = filters.category;
    if (filters?.isPublic !== undefined) where.isPublic = filters.isPublic;

    const [data, total] = await this.feedbackRepo.findAndCount({
      where,
      skip: filters?.offset ?? 0,
      take: filters?.limit ?? 50,
      order: { createdAt: 'DESC' },
    });

    return {
      data: data.map((f) => this.mapToDto(f)),
      total,
    };
  }

  async getStats(): Promise<FeedbackStatsDto> {
    const all = await this.feedbackRepo.find({ where: { isPublic: true } });

    const totalFeedback = all.length;
    const averageRating =
      totalFeedback > 0
        ? Math.round((all.reduce((sum, f) => sum + f.rating, 0) / totalFeedback) * 100) / 100
        : 0;

    const ratingDistribution: Record<string, number> = {};
    for (let r = 1; r <= 5; r++) {
      ratingDistribution[r.toString()] = all.filter((f) => f.rating === r).length;
    }

    const sentimentDistribution: Record<string, number> = {
      positive: all.filter((f) => f.sentiment === FeedbackSentiment.POSITIVE).length,
      neutral: all.filter((f) => f.sentiment === FeedbackSentiment.NEUTRAL).length,
      negative: all.filter((f) => f.sentiment === FeedbackSentiment.NEGATIVE).length,
    };

    const categoryDistribution: Record<string, number> = {};
    for (const cat of Object.values(FeedbackCategory)) {
      categoryDistribution[cat] = all.filter((f) => f.category === cat).length;
    }

    const recentFeedback = all
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((f) => this.mapToDto(f));

    return {
      totalFeedback,
      averageRating,
      ratingDistribution,
      sentimentDistribution,
      categoryDistribution,
      recentFeedback,
    };
  }

  private mapToDto(feedback: Feedback): FeedbackResponseDto {
    return {
      id: feedback.id,
      orderId: feedback.orderId,
      customerName: feedback.customerName,
      customerPhone: feedback.customerPhone,
      rating: feedback.rating,
      comment: feedback.comment,
      sentiment: feedback.sentiment,
      sentimentScore: feedback.sentimentScore,
      category: feedback.category,
      isPublic: feedback.isPublic,
      createdAt: feedback.createdAt,
    };
  }
}
