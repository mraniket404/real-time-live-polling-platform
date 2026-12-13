export type AnalyticsSessionStatus =
  | 'DRAFT'
  | 'LIVE'
  | 'ENDED';

export type AnalyticsPollStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'CLOSED';

export type AnalyticsPollType =
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'RATING'
  | 'SHORT_TEXT';

export interface AnalyticsSession {
  readonly id: string;
  readonly hostId: string;
  readonly title: string;
  readonly status: AnalyticsSessionStatus;
}

export interface AnalyticsPoll {
  readonly id: string;
  readonly sessionId: string;
  readonly question: string;
  readonly type: AnalyticsPollType;
  readonly status: AnalyticsPollStatus;
  readonly isQuiz: boolean;
  readonly points: number;
  readonly ratingMin: number | null;
  readonly ratingMax: number | null;
  readonly openedAt: Date | null;
  readonly closedAt: Date | null;
}

export interface AnalyticsPollContext {
  readonly session: AnalyticsSession;
  readonly poll: AnalyticsPoll;
}

export type AnalyticsAccessLevel =
  | 'AGGREGATE'
  | 'HOST_ONLY';