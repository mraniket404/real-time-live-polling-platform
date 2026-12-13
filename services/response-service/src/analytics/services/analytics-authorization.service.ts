import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { EntityManager } from 'typeorm';

import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsAccessLevel,
  AnalyticsPoll,
  AnalyticsPollContext,
  AnalyticsSession,
} from '../interfaces/analytics-access.interface';

@Injectable()
export class AnalyticsAuthorizationService {
  async authorizeSession(
    manager: EntityManager,
    sessionId: string,
    user: AuthenticatedUser,
    accessLevel: AnalyticsAccessLevel = 'AGGREGATE',
  ): Promise<AnalyticsSession> {
    const sessions =
      await manager.query<AnalyticsSession[]>(
        `
          SELECT
            id,
            host_id AS "hostId",
            title,
            status
          FROM session.sessions
          WHERE id = $1
          LIMIT 1
        `,
        [sessionId],
      );

    const session = sessions[0];

    if (!session) {
      throw new NotFoundException(
        'Session not found',
      );
    }

    await this.assertSessionAccess(
      manager,
      session,
      user,
      accessLevel,
    );

    return session;
  }

  async authorizePoll(
    manager: EntityManager,
    pollId: string,
    user: AuthenticatedUser,
    accessLevel: AnalyticsAccessLevel = 'AGGREGATE',
  ): Promise<AnalyticsPollContext> {
    const polls =
      await manager.query<AnalyticsPoll[]>(
        `
          SELECT
            id,
            session_id AS "sessionId",
            question,
            type,
            status,
            is_quiz AS "isQuiz",
            points,
            rating_min AS "ratingMin",
            rating_max AS "ratingMax",
            opened_at AS "openedAt",
            closed_at AS "closedAt"
          FROM session.polls
          WHERE id = $1
          LIMIT 1
        `,
        [pollId],
      );

    const poll = polls[0];

    if (!poll) {
      throw new NotFoundException(
        'Poll not found',
      );
    }

    const session = await this.authorizeSession(
      manager,
      poll.sessionId,
      user,
      accessLevel,
    );

    if (user.role === UserRole.PARTICIPANT) {
      if (poll.status === 'DRAFT') {
        throw new ForbiddenException(
          'Draft poll results are not available',
        );
      }

      if (poll.isQuiz && poll.status === 'OPEN') {
        throw new ForbiddenException(
          'Quiz results are available after the poll closes',
        );
      }
    }

    return {
      session,
      poll,
    };
  }

  private async assertSessionAccess(
    manager: EntityManager,
    session: AnalyticsSession,
    user: AuthenticatedUser,
    accessLevel: AnalyticsAccessLevel,
  ): Promise<void> {
    if (user.role === UserRole.HOST) {
      if (session.hostId !== user.userId) {
        throw new ForbiddenException(
          'You do not own this session',
        );
      }

      return;
    }

    if (user.role !== UserRole.PARTICIPANT) {
      throw new ForbiddenException(
        'Your role cannot access analytics',
      );
    }

    if (accessLevel === 'HOST_ONLY') {
      throw new ForbiddenException(
        'Only the session host can access detailed analytics',
      );
    }

    if (session.status === 'DRAFT') {
      throw new ForbiddenException(
        'Draft session analytics are not available',
      );
    }

    const memberships =
      await manager.query<{ isMember: boolean }[]>(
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
        'You are not a participant of this session',
      );
    }
  }
}