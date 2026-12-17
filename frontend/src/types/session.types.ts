export const SESSION_STATUS = {
  DRAFT: 'DRAFT',
  LIVE: 'LIVE',
  ENDED: 'ENDED',
} as const;

export type SessionStatus =
  (typeof SESSION_STATUS)[keyof typeof SESSION_STATUS];

export interface Session {
  id: string;
  hostId: string;
  title: string;
  description: string | null;
  joinCode: string;
  status: SessionStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSessionRequest {
  title: string;
  description?: string | null;
  scheduledAt?: string | null;
}

export interface UpdateSessionRequest {
  title?: string;
  description?: string | null;
  scheduledAt?: string | null;
}

export interface SessionFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: SessionStatus;
}

export interface JoinSessionRequest {
  joinCode: string;
}