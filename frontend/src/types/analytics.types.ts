import type {
  PaginationMeta,
} from './api.types';

import type {
  SessionStatus,
} from './session.types';

import type {
  PollType,
  PollStatus,
} from './poll.types';

import type {
  LeaderboardEntry,
} from './leaderboard.types';

import type {
  PollResults,
} from './results.types';

export interface AnalyticsFilters {
  pollType?: PollType;
  pollStatus?: PollStatus;
  from?: string;
  to?: string;
  topLimit?: number;
  page?: number;
  limit?: number;
}

export interface ResponseTimeStatistics {
  minimumMs: number | null;
  maximumMs: number | null;
  averageMs: number | null;
}

export interface SessionAnalyticsSummary {
  totalParticipants: number;
  activeParticipants: number;
  inactiveParticipants: number;
  totalPolls: number;
  totalResponses: number;
  eligibleResponseOpportunities: number;
  overallParticipationRate: number;
}

export interface PollTypeDistribution {
  singleChoice: number;
  multipleChoice: number;
  rating: number;
  shortText: number;
}

export interface PollStatusDistribution {
  draft: number;
  open: number;
  closed: number;
}

export interface SessionQuizStatistics {
  totalQuizPolls: number;
  totalQuizResponses: number;
  correctResponses: number;
  incorrectResponses: number;
  accuracyRate: number;
  maximumPossibleScore: number;
  totalAwardedScore: number;
  averageScorePerResponse: number | null;
}

export interface PollAnalyticsSummary {
  pollId: string;
  question: string;
  type: PollType;
  status: PollStatus;
  position: number;
  isQuiz: boolean;
  totalResponses: number;
  totalParticipants: number;
  unansweredParticipants: number;
  participationRate: number;
  averageResponseTimeMs: number | null;
  quizAccuracyRate: number | null;
}

export interface SessionAnalytics {
  sessionId: string;
  sessionTitle: string;
  sessionStatus: SessionStatus;
  filters: AnalyticsFilters;
  summary: SessionAnalyticsSummary;
  pollTypeDistribution: PollTypeDistribution;
  pollStatusDistribution: PollStatusDistribution;
  responseTime: ResponseTimeStatistics;
  quiz: SessionQuizStatistics;
  topScorers: LeaderboardEntry[];
  polls: PollAnalyticsSummary[];
  meta: PaginationMeta;
  generatedAt: string;
}

export interface PollQuizStatistics {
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

export interface PollAnalytics
  extends PollResults {
  unansweredParticipants: number;
  responseTime: ResponseTimeStatistics;
  quiz: PollQuizStatistics | null;
  shortText: ShortTextStatistics | null;
}