export type ResultPollType =
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'RATING'
  | 'SHORT_TEXT';

export type ResultPollStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'CLOSED';

export interface OptionResult {
  optionId: string;
  text: string;
  position: number;
  votes: number;
  percentage: number;
}

export interface RatingDistribution {
  rating: number;
  count: number;
  percentage: number;
}

export interface RatingResult {
  min: number;
  max: number;
  average: number | null;
  distribution: RatingDistribution[];
}

export interface PollResults {
  pollId: string;
  sessionId: string;
  question: string;
  type: ResultPollType;
  status: ResultPollStatus;
  isQuiz: boolean;
  totalResponses: number;
  totalParticipants: number;
  participationRate: number;
  options: OptionResult[] | null;
  rating: RatingResult | null;
  generatedAt: string;
}