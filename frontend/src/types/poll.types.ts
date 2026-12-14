export const POLL_TYPE = {
  SINGLE_CHOICE: 'SINGLE_CHOICE',
  MULTIPLE_CHOICE: 'MULTIPLE_CHOICE',
  RATING: 'RATING',
  SHORT_TEXT: 'SHORT_TEXT',
} as const;

export type PollType =
  (typeof POLL_TYPE)[keyof typeof POLL_TYPE];

export const POLL_STATUS = {
  DRAFT: 'DRAFT',
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
} as const;

export type PollStatus =
  (typeof POLL_STATUS)[keyof typeof POLL_STATUS];

export interface PollOption {
  id: string;
  text: string;
  isCorrect: boolean;
  position: number;
}

export interface Poll {
  id: string;
  sessionId: string;
  question: string;
  type: PollType;
  status: PollStatus;
  isQuiz: boolean;
  points: number;
  position: number;
  ratingMin: number | null;
  ratingMax: number | null;
  openedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  options: PollOption[];
}

export interface PollOptionRequest {
  text: string;
  isCorrect?: boolean;
}

export interface CreatePollRequest {
  question: string;
  type: PollType;
  isQuiz?: boolean;
  points?: number;
  ratingMin?: number;
  ratingMax?: number;
  options?: PollOptionRequest[];
}

export type UpdatePollRequest =
  Partial<CreatePollRequest>;

export interface PollFilters {
  page?: number;
  limit?: number;
  search?: string;
  type?: PollType;
  status?: PollStatus;
  isQuiz?: boolean;
}

export const POLL_TYPE_LABELS: Record<
  PollType,
  string
> = {
  SINGLE_CHOICE: 'Single choice',
  MULTIPLE_CHOICE: 'Multiple choice',
  RATING: 'Rating',
  SHORT_TEXT: 'Short text',
};

export function isChoicePoll(
  type: PollType,
): boolean {
  return (
    type === POLL_TYPE.SINGLE_CHOICE ||
    type === POLL_TYPE.MULTIPLE_CHOICE
  );
}