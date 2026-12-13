import type {
  AnalyticsPollStatus,
  AnalyticsPollType,
} from './analytics-access.interface';

export interface OptionResult {
  readonly optionId: string;
  readonly text: string;
  readonly position: number;
  readonly votes: number;
  readonly percentage: number;
}

export interface RatingDistribution {
  readonly rating: number;
  readonly count: number;
  readonly percentage: number;
}

export interface RatingResult {
  readonly min: number;
  readonly max: number;
  readonly average: number | null;
  readonly distribution: RatingDistribution[];
}

export interface PollResults {
  readonly pollId: string;
  readonly sessionId: string;
  readonly question: string;
  readonly type: AnalyticsPollType;
  readonly status: AnalyticsPollStatus;
  readonly isQuiz: boolean;

  readonly totalResponses: number;
  readonly totalParticipants: number;
  readonly participationRate: number;

  readonly options: OptionResult[] | null;
  readonly rating: RatingResult | null;

  readonly generatedAt: string;
}