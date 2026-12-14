import type {
  PollType,
  PollStatus,
} from './poll.types';

import type {
  SessionStatus,
} from './session.types';

export interface ParticipantSession {
  id: string;
  title: string;
  description: string | null;
  status: SessionStatus;
  startedAt: string | null;
}

export interface ParticipantOption {
  id: string;
  text: string;
  position: number;
}

export interface ParticipantPoll {
  id: string;
  question: string;
  type: PollType;
  status: PollStatus;
  isQuiz: boolean;
  points: number;
  position: number;
  ratingMin: number | null;
  ratingMax: number | null;
  openedAt: string | null;
  options: ParticipantOption[];
}

export interface ParticipantClosedPoll {
  id: string;
  question: string;
  type: PollType;
  status: 'CLOSED';
  isQuiz: boolean;
  position: number;
}

export interface JoinSessionRequest {
  joinCode: string;
}

export interface ParticipantSessionState {
  participantId: string;
  joinedAt: string;
  session: ParticipantSession;
  activePolls: ParticipantPoll[];
  closedPolls: ParticipantClosedPoll[];
}

export interface JoinSessionResponse
  extends ParticipantSessionState {
  message: string;
  alreadyJoined: boolean;
}