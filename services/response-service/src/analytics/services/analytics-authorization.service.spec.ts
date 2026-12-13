import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type { EntityManager } from 'typeorm';

import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsPoll,
  AnalyticsSession,
} from '../interfaces/analytics-access.interface';

import { AnalyticsAuthorizationService } from './analytics-authorization.service';

describe('AnalyticsAuthorizationService', () => {
  let service: AnalyticsAuthorizationService;

  let manager: EntityManager;

  let query: jest.Mock;

  const host: AuthenticatedUser = {
    userId: '11111111-1111-4111-8111-111111111111',
    role: UserRole.HOST,
    expiresAt: Date.now() + 900000,
  };

  const participant: AuthenticatedUser = {
    userId: '22222222-2222-4222-8222-222222222222',
    role: UserRole.PARTICIPANT,
    expiresAt: Date.now() + 900000,
  };

  const admin: AuthenticatedUser = {
    userId: '33333333-3333-4333-8333-333333333333',
    role: UserRole.ADMIN,
    expiresAt: Date.now() + 900000,
  };

  const anotherHost: AuthenticatedUser = {
    userId: '44444444-4444-4444-8444-444444444444',
    role: UserRole.HOST,
    expiresAt: Date.now() + 900000,
  };

  const session: AnalyticsSession = {
    id: '55555555-5555-4555-8555-555555555555',
    hostId: host.userId,
    title: 'JavaScript Workshop',
    status: 'LIVE',
  };

  const poll: AnalyticsPoll = {
    id: '66666666-6666-4666-8666-666666666666',
    sessionId: session.id,
    question: 'Which framework uses components?',
    type: 'SINGLE_CHOICE',
    status: 'OPEN',
    isQuiz: false,
    points: 0,
    ratingMin: null,
    ratingMax: null,
    openedAt: new Date(),
    closedAt: null,
  };

  beforeEach(() => {
    query = jest.fn();

    manager = {
      query,
    } as unknown as EntityManager;

    service = new AnalyticsAuthorizationService();
  });

  describe('authorizeSession', () => {
    it('allows a host to access their own session', async () => {
      query.mockResolvedValueOnce([session]);

      const result = await service.authorizeSession(
        manager,
        session.id,
        host,
      );

      expect(result).toEqual(session);

      expect(query).toHaveBeenCalledTimes(1);
    });

    it('rejects a host accessing another host session', async () => {
      query.mockResolvedValueOnce([session]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          anotherHost,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects a session that does not exist', async () => {
      query.mockResolvedValueOnce([]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          host,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('allows a joined participant to access a live session', async () => {
      query
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      const result = await service.authorizeSession(
        manager,
        session.id,
        participant,
      );

      expect(result).toEqual(session);

      expect(query).toHaveBeenCalledTimes(2);
    });

    it('allows a joined participant to access an ended session', async () => {
      const endedSession: AnalyticsSession = {
        ...session,
        status: 'ENDED',
      };

      query
        .mockResolvedValueOnce([endedSession])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      const result = await service.authorizeSession(
        manager,
        session.id,
        participant,
      );

      expect(result.status).toBe('ENDED');
    });

    it('rejects a participant without membership', async () => {
      query
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: false },
        ]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          participant,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects a participant accessing a draft session', async () => {
      query.mockResolvedValueOnce([
        {
          ...session,
          status: 'DRAFT',
        },
      ]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          participant,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(query).toHaveBeenCalledTimes(1);
    });

    it('rejects a participant accessing host-only analytics', async () => {
      query.mockResolvedValueOnce([session]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          participant,
          'HOST_ONLY',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(query).toHaveBeenCalledTimes(1);
    });

    it('rejects an admin accessing session analytics', async () => {
      query.mockResolvedValueOnce([session]);

      await expect(
        service.authorizeSession(
          manager,
          session.id,
          admin,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('authorizePoll', () => {
    it('allows a host to access their own poll', async () => {
      query
        .mockResolvedValueOnce([poll])
        .mockResolvedValueOnce([session]);

      const result = await service.authorizePoll(
        manager,
        poll.id,
        host,
      );

      expect(result).toEqual({
        session,
        poll,
      });
    });

    it('rejects a poll that does not exist', async () => {
      query.mockResolvedValueOnce([]);

      await expect(
        service.authorizePoll(
          manager,
          poll.id,
          host,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(query).toHaveBeenCalledTimes(1);
    });

    it('rejects a participant accessing a draft poll', async () => {
      query
        .mockResolvedValueOnce([
          {
            ...poll,
            status: 'DRAFT',
          },
        ])
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      await expect(
        service.authorizePoll(
          manager,
          poll.id,
          participant,
        ),
      ).rejects.toThrow(
        'Draft poll results are not available',
      );
    });

    it('rejects a participant accessing an open quiz', async () => {
      query
        .mockResolvedValueOnce([
          {
            ...poll,
            isQuiz: true,
            points: 10,
            status: 'OPEN',
          },
        ])
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      await expect(
        service.authorizePoll(
          manager,
          poll.id,
          participant,
        ),
      ).rejects.toThrow(
        'Quiz results are available after the poll closes',
      );
    });

    it('allows a participant to access a closed quiz', async () => {
      const closedQuiz: AnalyticsPoll = {
        ...poll,
        isQuiz: true,
        points: 10,
        status: 'CLOSED',
        closedAt: new Date(),
      };

      query
        .mockResolvedValueOnce([closedQuiz])
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      const result = await service.authorizePoll(
        manager,
        poll.id,
        participant,
      );

      expect(result.poll).toEqual(closedQuiz);
    });

    it('allows a participant to access an open normal poll', async () => {
      query
        .mockResolvedValueOnce([poll])
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      const result = await service.authorizePoll(
        manager,
        poll.id,
        participant,
      );

      expect(result.poll.status).toBe('OPEN');

      expect(result.poll.isQuiz).toBe(false);
    });

    it('allows the host to access an open quiz', async () => {
      const openQuiz: AnalyticsPoll = {
        ...poll,
        isQuiz: true,
        points: 10,
      };

      query
        .mockResolvedValueOnce([openQuiz])
        .mockResolvedValueOnce([session]);

      const result = await service.authorizePoll(
        manager,
        poll.id,
        host,
        'HOST_ONLY',
      );

      expect(result.poll).toEqual(openQuiz);
    });

    it('rejects another host accessing the poll', async () => {
      query
        .mockResolvedValueOnce([poll])
        .mockResolvedValueOnce([session]);

      await expect(
        service.authorizePoll(
          manager,
          poll.id,
          anotherHost,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('query security', () => {
    it('uses parameterized queries for resource and membership checks', async () => {
      query
        .mockResolvedValueOnce([poll])
        .mockResolvedValueOnce([session])
        .mockResolvedValueOnce([
          { isMember: true },
        ]);

      await service.authorizePoll(
        manager,
        poll.id,
        participant,
      );

      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('WHERE id = $1'),
        [poll.id],
      );

      expect(query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('WHERE id = $1'),
        [session.id],
      );

      expect(query).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining(
          'participant_id = $2',
        ),
        [
          session.id,
          participant.userId,
        ],
      );
    });
  });
});