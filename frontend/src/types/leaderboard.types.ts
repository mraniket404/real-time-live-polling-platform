import type {
  PaginationMeta,
} from './api.types';

import type {
  SessionStatus,
} from './session.types';

export interface LeaderboardEntry {
  rank: number;
  participantId: string;
  participantName: string;
  totalScore: number;
  attemptedQuestions: number;
  correctAnswers: number;
  averageResponseTimeMs: number | null;
}

export interface LeaderboardResponse {
  sessionId: string;
  sessionTitle: string;
  sessionStatus: SessionStatus;
  totalParticipants: number;
  totalQuizPolls: number;
  maximumScore: number;
  data: LeaderboardEntry[];
  meta: PaginationMeta;
  generatedAt: string;
}

export interface LeaderboardFilters {
  page?: number;
  limit?: number;
}