import {
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
} from 'typeorm';

import {
  UserRole,
} from '../../auth/enums/user-role.enum';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsSession,
} from '../interfaces/analytics-access.interface';

import type {
  LeaderboardSummaryRow,
  LeaderboardQueryRow,
} from '../interfaces/leaderboard.interface';

import {
  LEADERBOARD_SUMMARY_QUERY,
  LEADERBOARD_ENTRIES_QUERY,
} from '../queries/leaderboard.queries';

import {
  AnalyticsAuthorizationService,
} from './analytics-authorization.service';

import {
  LeaderboardService,
} from './leaderboard.service';

describe('LeaderboardService', () => {
  const SESSION_ID =
    '11111111-1111-4111-8111-111111111111';

  const HOST_ID =
    '22222222-2222-4222-8222-222222222222';

  const PARTICIPANT_ID =
    '33333333-3333-4333-8333-333333333333';

  const SECOND_PARTICIPANT_ID =
    '44444444-4444-4444-8444-444444444444';

  let service: LeaderboardService;

  const queryMock = jest.fn();

  const authorizeSessionMock = jest.fn();

  const manager = {
    query: queryMock,
  } as unknown as EntityManager;

  const transactionMock = jest.fn(
    async (
      _isolationLevel: string,
      callback: (
        entityManager: EntityManager,
      ) => Promise<unknown>,
    ) => callback(manager),
  );

  const dataSource = {
    transaction: transactionMock,
  } as unknown as DataSource;

  const authorizationService = {
    authorizeSession: authorizeSessionMock,
  } as unknown as AnalyticsAuthorizationService;

  const host: AuthenticatedUser = {
    userId: HOST_ID,
    role: UserRole.HOST,
    expiresAt: Date.now() + 900000,
  };

  const participant: AuthenticatedUser = {
    userId: PARTICIPANT_ID,
    role: UserRole.PARTICIPANT,
    expiresAt: Date.now() + 900000,
  };

  const session: AnalyticsSession = {
    id: SESSION_ID,
    hostId: HOST_ID,
    title: 'JavaScript Workshop',
    status: 'LIVE',
  };

  const defaultSummary: LeaderboardSummaryRow = {
    totalParticipants: '2',
    totalQuizPolls: '3',
    maximumScore: '50',
  };

  const defaultEntry: LeaderboardQueryRow = {
    rank: '1',
    participantId: PARTICIPANT_ID,
    participantName: 'Participant A',
    totalScore: '40',
    attemptedQuestions: '3',
    correctAnswers: '2',
    averageResponseTimeMs: '4200.50',
  };

  function mockLeaderboard(
    summary: LeaderboardSummaryRow = defaultSummary,
    entries: LeaderboardQueryRow[] = [defaultEntry],
  ): void {
    queryMock
      .mockResolvedValueOnce([summary])
      .mockResolvedValueOnce(entries);
  }

  beforeEach(() => {
    queryMock.mockReset();

    authorizeSessionMock.mockReset();

    transactionMock.mockClear();

    authorizeSessionMock.mockResolvedValue(
      session,
    );

    service = new LeaderboardService(
      dataSource,
      authorizationService,
    );
  });

  // ====================================================
  // LB01: SUCCESSFUL LEADERBOARD RETRIEVAL
  // ====================================================

  it('LB01: should return a valid leaderboard response', async () => {
    mockLeaderboard();

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result).toMatchObject({
      sessionId: SESSION_ID,
      sessionTitle: 'JavaScript Workshop',
      sessionStatus: 'LIVE',
      totalParticipants: 2,
      totalQuizPolls: 3,
      maximumScore: 50,
      data: [
        {
          rank: 1,
          participantId: PARTICIPANT_ID,
          participantName: 'Participant A',
          totalScore: 40,
          attemptedQuestions: 3,
          correctAnswers: 2,
          averageResponseTimeMs: 4200.5,
        },
      ],
      meta: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    });

    expect(
      Number.isNaN(Date.parse(result.generatedAt)),
    ).toBe(false);
  });

  // ====================================================
  // LB02: HOST QUIZ VISIBILITY
  // ====================================================

  it('LB02: should include open quizzes for the host', async () => {
    mockLeaderboard();

    await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      1,
      LEADERBOARD_SUMMARY_QUERY,
      [SESSION_ID, true],
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      2,
      LEADERBOARD_ENTRIES_QUERY,
      [SESSION_ID, true, 10, 0],
    );
  });

  // ====================================================
  // LB03: PARTICIPANT QUIZ VISIBILITY
  // ====================================================

  it('LB03: should exclude open quizzes for participants', async () => {
    mockLeaderboard();

    await service.getLeaderboard(
      SESSION_ID,
      participant,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      1,
      LEADERBOARD_SUMMARY_QUERY,
      [SESSION_ID, false],
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      2,
      LEADERBOARD_ENTRIES_QUERY,
      [SESSION_ID, false, 10, 0],
    );
  });

  // ====================================================
  // LB04: TRANSACTION ISOLATION
  // ====================================================

  it('LB04: should use REPEATABLE READ transaction isolation', async () => {
    mockLeaderboard();

    await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(transactionMock).toHaveBeenCalledTimes(1);

    expect(transactionMock).toHaveBeenCalledWith(
      'REPEATABLE READ',
      expect.any(Function),
    );

    expect(
      authorizeSessionMock,
    ).toHaveBeenCalledWith(
      manager,
      SESSION_ID,
      host,
      'AGGREGATE',
    );
  });

  // ====================================================
  // LB05: PAGINATION OFFSET
  // ====================================================

  it('LB05: should calculate the correct pagination offset', async () => {
    mockLeaderboard({
      ...defaultSummary,
      totalParticipants: '100',
    });

    await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 3,
        limit: 10,
      },
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      2,
      LEADERBOARD_ENTRIES_QUERY,
      [SESSION_ID, true, 10, 20],
    );
  });

  // ====================================================
  // LB06: GLOBAL RANK PRESERVATION
  // ====================================================

  it('LB06: should preserve database-generated global ranks', async () => {
    mockLeaderboard(
      {
        ...defaultSummary,
        totalParticipants: '30',
      },
      [
        {
          ...defaultEntry,
          rank: '11',
        },
      ],
    );

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 2,
        limit: 10,
      },
    );

    expect(result.data[0].rank).toBe(11);
  });

  // ====================================================
  // LB07: TIED RANKS
  // ====================================================

  it('LB07: should preserve equal ranks for tied participants', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        defaultEntry,
        {
          ...defaultEntry,
          participantId: SECOND_PARTICIPANT_ID,
          participantName: 'Participant B',
          rank: '1',
        },
      ],
    );

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.data).toHaveLength(2);

    expect(result.data[0].rank).toBe(1);

    expect(result.data[1].rank).toBe(1);

    expect(result.data[0].totalScore).toBe(
      result.data[1].totalScore,
    );
  });

  // ====================================================
  // LB08: ZERO-SCORE PARTICIPANT
  // ====================================================

  it('LB08: should include participants with zero scores', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        {
          ...defaultEntry,
          totalScore: '0',
          attemptedQuestions: '0',
          correctAnswers: '0',
          averageResponseTimeMs: null,
        },
      ],
    );

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.data[0]).toMatchObject({
      totalScore: 0,
      attemptedQuestions: 0,
      correctAnswers: 0,
      averageResponseTimeMs: null,
    });
  });

  // ====================================================
  // LB09: NULL RESPONSE TIME
  // ====================================================

  it('LB09: should preserve null average response time', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        {
          ...defaultEntry,
          averageResponseTimeMs: null,
        },
      ],
    );

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(
      result.data[0].averageResponseTimeMs,
    ).toBeNull();
  });

  // ====================================================
  // LB10: DECIMAL RESPONSE TIME
  // ====================================================

  it('LB10: should convert decimal response time into a number', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        {
          ...defaultEntry,
          averageResponseTimeMs: '1250.75',
        },
      ],
    );

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(
      result.data[0].averageResponseTimeMs,
    ).toBe(1250.75);
  });

  // ====================================================
  // LB11: EMPTY SESSION
  // ====================================================

  it('LB11: should return an empty leaderboard for a session without participants', async () => {
    queryMock.mockResolvedValueOnce([
      {
        totalParticipants: '0',
        totalQuizPolls: '0',
        maximumScore: '0',
      },
    ]);

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.data).toEqual([]);

    expect(result.totalParticipants).toBe(0);

    expect(result.totalQuizPolls).toBe(0);

    expect(result.maximumScore).toBe(0);

    expect(result.meta.totalPages).toBe(0);

    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  // ====================================================
  // LB12: OUT-OF-RANGE PAGE
  // ====================================================

  it('LB12: should skip the entries query for an out-of-range page', async () => {
    queryMock.mockResolvedValueOnce([
      {
        ...defaultSummary,
        totalParticipants: '15',
      },
    ]);

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 5,
        limit: 10,
      },
    );

    expect(result.data).toEqual([]);

    expect(result.meta).toEqual({
      page: 5,
      limit: 10,
      total: 15,
      totalPages: 2,
    });

    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  // ====================================================
  // LB13: TOTAL PAGES
  // ====================================================

  it('LB13: should calculate total pages correctly', async () => {
    mockLeaderboard({
      ...defaultSummary,
      totalParticipants: '53',
    });

    const result = await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 1,
        limit: 10,
      },
    );

    expect(result.meta.total).toBe(53);

    expect(result.meta.totalPages).toBe(6);
  });

  // ====================================================
  // LB14: FORBIDDEN SESSION ACCESS
  // ====================================================

  it('LB14: should reject unauthorized session access before querying leaderboard data', async () => {
    authorizeSessionMock.mockRejectedValueOnce(
      new ForbiddenException(
        'Session access denied',
      ),
    );

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        participant,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(queryMock).not.toHaveBeenCalled();
  });

  // ====================================================
  // LB15: SESSION NOT FOUND
  // ====================================================

  it('LB15: should propagate session not found errors', async () => {
    authorizeSessionMock.mockRejectedValueOnce(
      new NotFoundException(
        'Session not found',
      ),
    );

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(queryMock).not.toHaveBeenCalled();
  });

  // ====================================================
  // LB16: MISSING SUMMARY
  // ====================================================

  it('LB16: should reject a missing database summary', async () => {
    queryMock.mockResolvedValueOnce([]);

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );

    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  // ====================================================
  // LB17: INVALID NUMERIC VALUE
  // ====================================================

  it('LB17: should reject invalid numeric database values', async () => {
    queryMock.mockResolvedValueOnce([
      {
        ...defaultSummary,
        totalParticipants: 'invalid',
      },
    ]);

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ====================================================
  // LB18: UNSAFE INTEGER
  // ====================================================

  it('LB18: should reject values outside JavaScript safe integer range', async () => {
    queryMock.mockResolvedValueOnce([
      {
        ...defaultSummary,
        maximumScore: '9007199254740993',
      },
    ]);

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ====================================================
  // LB19: INVALID RANK
  // ====================================================

  it('LB19: should reject a rank smaller than one', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        {
          ...defaultEntry,
          rank: '0',
        },
      ],
    );

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ====================================================
  // LB20: NEGATIVE RESPONSE TIME
  // ====================================================

  it('LB20: should reject negative response times', async () => {
    mockLeaderboard(
      defaultSummary,
      [
        {
          ...defaultEntry,
          averageResponseTimeMs: '-100',
        },
      ],
    );

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ====================================================
  // LB21: DATABASE ERROR
  // ====================================================

  it('LB21: should propagate unexpected database errors', async () => {
    queryMock.mockRejectedValueOnce(
      new Error(
        'Database connection unavailable',
      ),
    );

    await expect(
      service.getLeaderboard(
        SESSION_ID,
        host,
        {
          page: 1,
          limit: 10,
        },
      ),
    ).rejects.toThrow(
      'Database connection unavailable',
    );
  });

  // ====================================================
  // LB22: PARAMETERIZED SQL
  // ====================================================

  it('LB22: should execute parameterized SQL queries after authorization', async () => {
    mockLeaderboard({
      ...defaultSummary,
      totalParticipants: '50',
    });

    await service.getLeaderboard(
      SESSION_ID,
      host,
      {
        page: 2,
        limit: 20,
      },
    );

    expect(queryMock).toHaveBeenCalledTimes(2);

    expect(queryMock).toHaveBeenNthCalledWith(
      1,
      LEADERBOARD_SUMMARY_QUERY,
      [SESSION_ID, true],
    );

    expect(queryMock).toHaveBeenNthCalledWith(
      2,
      LEADERBOARD_ENTRIES_QUERY,
      [SESSION_ID, true, 20, 20],
    );

    expect(
      authorizeSessionMock.mock.invocationCallOrder[0],
    ).toBeLessThan(
      queryMock.mock.invocationCallOrder[0],
    );
  });
});