import type {
  AnalyticsSessionStatus,
  AnalyticsPollStatus,
  AnalyticsPollType,
} from './analytics-access.interface';

import type {
  ResponseTimeStatistics,
} from './poll-analytics.interface';

import type {
  LeaderboardEntry,
} from './leaderboard.interface';

// ======================================================
// APPLIED FILTERS
// ======================================================

export interface SessionAnalyticsFilters {
  pollType: AnalyticsPollType | null;

  pollStatus: AnalyticsPollStatus | null;

  from: string | null;

  to: string | null;

  topLimit: number;
}

// ======================================================
// SESSION SUMMARY
// ======================================================

export interface SessionAnalyticsSummary {
  totalParticipants: number;

  activeParticipants: number;

  inactiveParticipants: number;

  totalPolls: number;

  totalResponses: number;

  eligibleResponseOpportunities: number;

  overallParticipationRate: number;
}

// ======================================================
// POLL TYPE DISTRIBUTION
// ======================================================

export interface PollTypeDistribution {
  singleChoice: number;

  multipleChoice: number;

  rating: number;

  shortText: number;
}

// ======================================================
// POLL STATUS DISTRIBUTION
// ======================================================

export interface PollStatusDistribution {
  draft: number;

  open: number;

  closed: number;
}

// ======================================================
// SESSION QUIZ STATISTICS
// ======================================================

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

// ======================================================
// POLL-WISE ANALYTICS
// ======================================================

export interface SessionPollAnalytics {
  pollId: string;

  question: string;

  type: AnalyticsPollType;

  status: AnalyticsPollStatus;

  position: number;

  isQuiz: boolean;

  totalResponses: number;

  totalParticipants: number;

  unansweredParticipants: number;

  participationRate: number;

  averageResponseTimeMs: number | null;

  quizAccuracyRate: number | null;
}

// ======================================================
// PAGINATION
// ======================================================

export interface SessionAnalyticsPaginationMeta {
  page: number;

  limit: number;

  total: number;

  totalPages: number;
}

// ======================================================
// COMPLETE SESSION ANALYTICS
// ======================================================

export interface SessionAnalyticsResponse {
  sessionId: string;

  sessionTitle: string;

  sessionStatus: AnalyticsSessionStatus;

  filters: SessionAnalyticsFilters;

  summary: SessionAnalyticsSummary;

  pollTypeDistribution: PollTypeDistribution;

  pollStatusDistribution: PollStatusDistribution;

  responseTime: ResponseTimeStatistics;

  quiz: SessionQuizStatistics;

  topScorers: LeaderboardEntry[];

  polls: SessionPollAnalytics[];

  meta: SessionAnalyticsPaginationMeta;

  generatedAt: string;
}

// ======================================================
// RAW POSTGRESQL SUMMARY ROW
// ======================================================

export interface SessionAnalyticsSummaryRow {
  totalParticipants: string;

  activeParticipants: string;

  totalPolls: string;

  totalResponses: string;

  eligibleResponseOpportunities: string;

  singleChoice: string;

  multipleChoice: string;

  rating: string;

  shortText: string;

  draft: string;

  open: string;

  closed: string;

  minimumMs: string | null;

  maximumMs: string | null;

  averageMs: string | null;

  totalQuizPolls: string;

  totalQuizResponses: string;

  correctResponses: string;

  incorrectResponses: string;

  maximumPossibleScore: string;

  totalAwardedScore: string;

  averageScorePerResponse: string | null;
}

// ======================================================
// RAW POSTGRESQL POLL ANALYTICS ROW
// ======================================================

export interface SessionPollAnalyticsRow {
  pollId: string;

  question: string;

  type: AnalyticsPollType;

  status: AnalyticsPollStatus;

  position: number;

  isQuiz: boolean;

  totalResponses: string;

  totalParticipants: string;

  averageResponseTimeMs: string | null;

  correctResponses: string;
}