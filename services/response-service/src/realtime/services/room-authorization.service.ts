import {
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import type {
  SocketUser,
} from '../interfaces/authenticated-socket.interface';

interface SessionRecord {
  id: string;
  hostId: string;
  status: 'DRAFT' | 'LIVE' | 'ENDED';
}

export interface RoomAuthorizationResult {
  sessionId: string;
  canJoinHostRoom: boolean;
}

@Injectable()
export class RoomAuthorizationService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  async authorizeSessionJoin(
    user: SocketUser,
    sessionId: string,
  ): Promise<RoomAuthorizationResult> {
    if (user.expiresAt <= Date.now()) {
      throw new UnauthorizedException(
        'Authentication token expired',
      );
    }

    if (
      user.role !== 'HOST' &&
      user.role !== 'PARTICIPANT'
    ) {
      throw new ForbiddenException(
        'Session access denied',
      );
    }

    const sessions =
      await this.dataSource.query<SessionRecord[]>(
        `
          SELECT
            id,
            host_id AS "hostId",
            status
          FROM session.sessions
          WHERE id = $1
          LIMIT 1
        `,
        [sessionId],
      );

    const session = sessions[0];

    if (!session) {
      throw new ForbiddenException(
        'Session access denied',
      );
    }

    if (user.role === 'HOST') {
      if (session.hostId !== user.userId) {
        throw new ForbiddenException(
          'Session access denied',
        );
      }

      return {
        sessionId: session.id,
        canJoinHostRoom: true,
      };
    }

    if (session.status !== 'LIVE') {
      throw new ForbiddenException(
        'Session is not live',
      );
    }

    const memberships =
      await this.dataSource.query<
        { isMember: boolean }[]
      >(
        `
          SELECT EXISTS (
            SELECT 1
            FROM session.session_participants
            WHERE session_id = $1
              AND participant_id = $2
          ) AS "isMember"
        `,
        [session.id, user.userId],
      );

    if (!memberships[0]?.isMember) {
      throw new ForbiddenException(
        'Session access denied',
      );
    }

    return {
      sessionId: session.id,
      canJoinHostRoom: false,
    };
  }
}