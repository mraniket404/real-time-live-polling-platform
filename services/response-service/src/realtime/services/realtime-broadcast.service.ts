import {
  Injectable,
  Logger,
} from '@nestjs/common';

import { RealtimeGateway } from '../realtime.gateway';

import {
  REALTIME_EVENTS,
} from '../constants/realtime-events.constants';

import {
  REALTIME_ROOMS,
} from '../constants/realtime-rooms.constants';

interface SessionEventPayload {
  eventId: string;
  sessionId: string;
  occurredAt: string;
}

interface PollEventPayload
  extends SessionEventPayload {
  pollId: string;
}

interface ResultsUpdatedPayload {
  eventId: string;
  sessionId: string;
  pollId: string;
  updatedAt: string;
}

interface LeaderboardUpdatedPayload {
  eventId: string;
  sessionId: string;
  updatedAt: string;
}

interface SubmissionProcessedPayload {
  eventId: string;
  sessionId: string;
  pollId: string;
  responseId: string;
  processedAt: string;
}

interface SubmissionFailedPayload {
  eventId: string;
  sessionId: string;
  pollId: string;
  errorCode: string;
  processedAt: string;
}

@Injectable()
export class RealtimeBroadcastService {
  private readonly logger = new Logger(
    RealtimeBroadcastService.name,
  );

  constructor(
    private readonly gateway: RealtimeGateway,
  ) {}

  private emitToRoom(
    room: string,
    event: string,
    payload: object,
  ): void {
    if (!this.gateway.server) {
      throw new Error(
        'Realtime gateway is unavailable',
      );
    }

    this.gateway.server
      .to(room)
      .emit(event, payload);

    this.logger.debug(
      `Realtime event emitted: ${event}`,
    );
  }

  broadcastSessionStarted(
    payload: SessionEventPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.SESSION_UPDATED,
      {
        ...payload,
        status: 'LIVE',
      },
    );
  }

  broadcastSessionEnded(
    payload: SessionEventPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.SESSION_ENDED,
      {
        ...payload,
        status: 'ENDED',
      },
    );
  }

  broadcastPollOpened(
    payload: PollEventPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.POLL_OPENED,
      payload,
    );
  }

  broadcastPollClosed(
    payload: PollEventPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.POLL_CLOSED,
      payload,
    );
  }

  broadcastResultsUpdated(
    payload: ResultsUpdatedPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.RESULTS_UPDATED,
      payload,
    );
  }

  broadcastLeaderboardUpdated(
    payload: LeaderboardUpdatedPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.session(
        payload.sessionId,
      ),
      REALTIME_EVENTS.LEADERBOARD_UPDATED,
      payload,
    );
  }

  broadcastSubmissionProcessed(
    participantId: string,
    payload: SubmissionProcessedPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.user(participantId),
      REALTIME_EVENTS.SUBMISSION_PROCESSED,
      payload,
    );
  }

  broadcastSubmissionFailed(
    participantId: string,
    payload: SubmissionFailedPayload,
  ): void {
    this.emitToRoom(
      REALTIME_ROOMS.user(participantId),
      REALTIME_EVENTS.SUBMISSION_FAILED,
      payload,
    );
  }
}