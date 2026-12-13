import type { PollResults } from './poll-results.interface';

export interface ResponseTimeStatistics {
  minimumMs: number | null;

  maximumMs: number | null;

  averageMs: number | null;
}

export interface QuizStatistics {
  maximumPoints: number;

  correctResponses: number;

  incorrectResponses: number;

  accuracyRate: number;

  averageScore: number | null;

  minimumScore: number | null;

  maximumScore: number | null;

  totalScore: number;
}

export interface ShortTextStatistics {
  totalAnswers: number;

  minimumLength: number | null;

  maximumLength: number | null;

  averageLength: number | null;
}

export interface PollAnalytics extends PollResults {
  unansweredParticipants: number;

  responseTime: ResponseTimeStatistics;

  quiz: QuizStatistics | null;

  shortText: ShortTextStatistics | null;
}

export interface ResponseTimeQueryRow {
  minimumMs: string | null;

  maximumMs: string | null;

  averageMs: string | null;
}

export interface QuizStatisticsQueryRow {
  correctResponses: string;

  incorrectResponses: string;

  averageScore: string | null;

  minimumScore: string | null;

  maximumScore: string | null;

  totalScore: string;
}

export interface ShortTextStatisticsQueryRow {
  totalAnswers: string;

  minimumLength: string | null;

  maximumLength: string | null;

  averageLength: string | null;
}