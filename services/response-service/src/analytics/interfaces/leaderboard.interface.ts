import type {
  AnalyticsSessionStatus,
} from './analytics-access.interface';

export interface LeaderboardEntry {
  readonly rank: number;

  readonly participantId: string;

  readonly participantName: string;

  readonly totalScore: number;

  readonly attemptedQuestions: number;

  readonly correctAnswers: number;

  readonly averageResponseTimeMs: number | null;
}

export interface LeaderboardPaginationMeta {
  readonly page: number;

  readonly limit: number;

  readonly total: number;

  readonly totalPages: number;
}

export interface LeaderboardResponse {
  readonly sessionId: string;

  readonly sessionTitle: string;

  readonly sessionStatus: AnalyticsSessionStatus;

  readonly totalParticipants: number;

  readonly totalQuizPolls: number;

  readonly maximumScore: number;

  readonly data: LeaderboardEntry[];

  readonly meta: LeaderboardPaginationMeta;

  readonly generatedAt: string;
}

export interface LeaderboardSummaryRow {
  readonly totalParticipants: string;

  readonly totalQuizPolls: string;

  readonly maximumScore: string;
}

export interface LeaderboardQueryRow {
  readonly rank: string;

  readonly participantId: string;

  readonly participantName: string;

  readonly totalScore: string;

  readonly attemptedQuestions: string;

  readonly correctAnswers: string;

  readonly averageResponseTimeMs: string | null;
}