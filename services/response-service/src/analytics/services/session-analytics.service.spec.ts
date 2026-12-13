import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import {
  Test,
  TestingModule,
} from '@nestjs/testing';

import {
  DataSource,
  EntityManager,
} from 'typeorm';

import {
  SessionAnalyticsService,
} from './session-analytics.service';

import {
  AnalyticsAuthorizationService,
} from './analytics-authorization.service';

import {
  SessionAnalyticsQueryDto,
} from '../dto/session-analytics-query.dto';

import {
  UserRole,
} from '../../auth/enums/user-role.enum';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import {
  SESSION_ANALYTICS_SUMMARY_QUERY,
  SESSION_POLL_ANALYTICS_QUERY,
  SESSION_TOP_SCORERS_QUERY,
} from '../queries/session-analytics.queries';

describe('SessionAnalyticsService', () => {
  let service: SessionAnalyticsService;

  const sessionId =
    '11111111-1111-4111-8111-111111111111';

  const hostId =
    '22222222-2222-4222-8222-222222222222';

  const participantId =
    '33333333-3333-4333-8333-333333333333';

  const pollId =
    '44444444-4444-4444-8444-444444444444';

  const host: AuthenticatedUser = {
    userId: hostId,
    role: UserRole.HOST,
    expiresAt: Math.floor(Date.now() / 1000) + 900,
  };

  // ====================================================
  // MOCK DATABASE MANAGER
  // ====================================================

  const manager = {
    query: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(),
  };

  const authorizationService = {
    authorizeSession: jest.fn(),
  };

  // ====================================================
  // MOCK SESSION
  // ====================================================

  const session = {
    id: sessionId,
    hostId,
    title: 'Full Stack Workshop',
    status: 'ENDED',
  };

  // ====================================================
  // MOCK SUMMARY DATABASE ROW
  // ====================================================

  const summaryRow = {
    totalParticipants: '3',

    activeParticipants: '2',

    totalPolls: '5',

    totalResponses: '8',

    eligibleResponseOpportunities: '15',

    singleChoice: '2',

    multipleChoice: '1',

    rating: '1',

    shortText: '1',

    draft: '0',

    open: '0',

    closed: '5',

    minimumMs: '100',

    maximumMs: '900',

    averageMs: '450.50',

    totalQuizPolls: '2',

    totalQuizResponses: '2',

    correctResponses: '1',

    incorrectResponses: '1',

    maximumPossibleScore: '15',

    totalAwardedScore: '10',

    averageScorePerResponse: '5.00',
  };

  // ====================================================
  // MOCK POLL ANALYTICS ROW
  // ====================================================

  const pollRow = {
    pollId,

    question: 'Which technology processes events?',

    type: 'SINGLE_CHOICE',

    status: 'CLOSED',

    position: 1,

    isQuiz: true,

    totalResponses: '2',

    totalParticipants: '3',

    averageResponseTimeMs: '500.50',

    correctResponses: '1',
  };

  // ====================================================
  // MOCK TOP SCORER ROW
  // ====================================================

  const topScorerRow = {
    rank: '1',

    participantId,

    participantName: 'Participant A',

    totalScore: '10',

    attemptedQuestions: '1',

    correctAnswers: '1',

    averageResponseTimeMs: '400.25',
  };

  // ====================================================
  // EMPTY SUMMARY FIXTURE
  // ====================================================

  const emptySummaryRow = {
    ...summaryRow,

    activeParticipants: '0',

    totalPolls: '0',

    totalResponses: '0',

    eligibleResponseOpportunities: '0',

    singleChoice: '0',

    multipleChoice: '0',

    rating: '0',

    shortText: '0',

    draft: '0',

    open: '0',

    closed: '0',

    minimumMs: null,

    maximumMs: null,

    averageMs: null,

    totalQuizPolls: '0',

    totalQuizResponses: '0',

    correctResponses: '0',

    incorrectResponses: '0',

    maximumPossibleScore: '0',

    totalAwardedScore: '0',

    averageScorePerResponse: null,
  };

  // ====================================================
  // QUERY DTO HELPER
  // ====================================================

  function createQuery(
    overrides: Partial<SessionAnalyticsQueryDto> = {},
  ): SessionAnalyticsQueryDto {
    return Object.assign(
      new SessionAnalyticsQueryDto(),
      overrides,
    );
  }

  // ====================================================
  // TEST SETUP
  // ====================================================

  beforeEach(async () => {
    jest.resetAllMocks();

    dataSource.transaction.mockImplementation(
      async (
        _isolation: string,
        callback: (
          entityManager: EntityManager,
        ) => Promise<unknown>,
      ) =>
        callback(
          manager as unknown as EntityManager,
        ),
    );

    authorizationService.authorizeSession
      .mockResolvedValue(session);

    manager.query.mockImplementation(
      async (sql: string) => {
        if (
          sql === SESSION_ANALYTICS_SUMMARY_QUERY
        ) {
          return [{ ...summaryRow }];
        }

        if (
          sql === SESSION_POLL_ANALYTICS_QUERY
        ) {
          return [{ ...pollRow }];
        }

        if (
          sql === SESSION_TOP_SCORERS_QUERY
        ) {
          return [{ ...topScorerRow }];
        }

        throw new Error(
          'Unexpected SQL query',
        );
      },
    );

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          SessionAnalyticsService,

          {
            provide: DataSource,
            useValue: dataSource,
          },

          {
            provide:
              AnalyticsAuthorizationService,

            useValue:
              authorizationService,
          },
        ],
      }).compile();

    service = module.get(
      SessionAnalyticsService,
    );
  });

  // ====================================================
  // SAU01: SERVICE INITIALIZATION
  // ====================================================

  it('SAU01: should initialize the service', () => {
    expect(service).toBeDefined();
  });

  // ====================================================
  // SAU02: COMPLETE SESSION INFORMATION
  // ====================================================

  it('SAU02: should return session information', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.sessionId).toBe(sessionId);

    expect(result.sessionTitle)
      .toBe('Full Stack Workshop');

    expect(result.sessionStatus)
      .toBe('ENDED');

    expect(
      Number.isNaN(
        Date.parse(result.generatedAt),
      ),
    ).toBe(false);
  });

  // ====================================================
  // SAU03: TRANSACTION ISOLATION
  // ====================================================

  it('SAU03: should use REPEATABLE READ transaction', async () => {
    await service.getSessionAnalytics(
      sessionId,
      host,
      createQuery(),
    );

    expect(dataSource.transaction)
      .toHaveBeenCalledTimes(1);

    expect(dataSource.transaction)
      .toHaveBeenCalledWith(
        'REPEATABLE READ',
        expect.any(Function),
      );
  });

  // ====================================================
  // SAU04: HOST AUTHORIZATION
  // ====================================================

  it('SAU04: should enforce HOST_ONLY authorization', async () => {
    await service.getSessionAnalytics(
      sessionId,
      host,
      createQuery(),
    );

    expect(
      authorizationService.authorizeSession,
    ).toHaveBeenCalledWith(
      manager,
      sessionId,
      host,
      'HOST_ONLY',
    );
  });

  // ====================================================
  // SAU05: PARTICIPANT SUMMARY
  // ====================================================

  it('SAU05: should calculate participant statistics', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.summary.totalParticipants)
      .toBe(3);

    expect(result.summary.activeParticipants)
      .toBe(2);

    expect(result.summary.inactiveParticipants)
      .toBe(1);
  });

  // ====================================================
  // SAU06: WEIGHTED PARTICIPATION RATE
  // ====================================================

  it('SAU06: should calculate weighted participation rate', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.summary.totalResponses)
      .toBe(8);

    expect(
      result.summary.eligibleResponseOpportunities,
    ).toBe(15);

    expect(
      result.summary.overallParticipationRate,
    ).toBe(53.33);
  });

  // ====================================================
  // SAU07: POLL TYPE DISTRIBUTION
  // ====================================================

  it('SAU07: should map poll type distribution', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.pollTypeDistribution)
      .toEqual({
        singleChoice: 2,
        multipleChoice: 1,
        rating: 1,
        shortText: 1,
      });
  });

  // ====================================================
  // SAU08: POLL STATUS DISTRIBUTION
  // ====================================================

  it('SAU08: should map poll status distribution', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.pollStatusDistribution)
      .toEqual({
        draft: 0,
        open: 0,
        closed: 5,
      });
  });

  // ====================================================
  // SAU09: RESPONSE TIME STATISTICS
  // ====================================================

  it('SAU09: should convert response time values', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.responseTime)
      .toEqual({
        minimumMs: 100,
        maximumMs: 900,
        averageMs: 450.5,
      });
  });

  // ====================================================
  // SAU10: QUIZ STATISTICS
  // ====================================================

  it('SAU10: should calculate quiz statistics', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.quiz).toEqual({
      totalQuizPolls: 2,

      totalQuizResponses: 2,

      correctResponses: 1,

      incorrectResponses: 1,

      accuracyRate: 50,

      maximumPossibleScore: 15,

      totalAwardedScore: 10,

      averageScorePerResponse: 5,
    });
  });

  // ====================================================
  // SAU11: POLL-WISE ANALYTICS
  // ====================================================

  it('SAU11: should map poll-wise analytics', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.polls[0]).toEqual({
      pollId,

      question:
        'Which technology processes events?',

      type: 'SINGLE_CHOICE',

      status: 'CLOSED',

      position: 1,

      isQuiz: true,

      totalResponses: 2,

      totalParticipants: 3,

      unansweredParticipants: 1,

      participationRate: 66.67,

      averageResponseTimeMs: 500.5,

      quizAccuracyRate: 50,
    });
  });

  // ====================================================
  // SAU12: TOP SCORER MAPPING
  // ====================================================

  it('SAU12: should map top scorers', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.topScorers).toEqual([
      {
        rank: 1,

        participantId,

        participantName: 'Participant A',

        totalScore: 10,

        attemptedQuestions: 1,

        correctAnswers: 1,

        averageResponseTimeMs: 400.25,
      },
    ]);
  });

  // ====================================================
  // SAU13: PAGINATION METADATA
  // ====================================================

  it('SAU13: should calculate pagination metadata', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery({
          page: 2,
          limit: 2,
        }),
      );

    expect(result.meta).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  // ====================================================
  // SAU14: PAGINATION SQL PARAMETERS
  // ====================================================

  it('SAU14: should pass correct limit and offset', async () => {
    await service.getSessionAnalytics(
      sessionId,
      host,
      createQuery({
        page: 3,
        limit: 2,
      }),
    );

    expect(manager.query)
      .toHaveBeenCalledWith(
        SESSION_POLL_ANALYTICS_QUERY,

        [
          sessionId,
          null,
          null,
          null,
          null,
          2,
          4,
        ],
      );
  });

  // ====================================================
  // SAU15: FILTER PARAMETERS
  // ====================================================

  it('SAU15: should pass filters to all aggregation queries', async () => {
    const query = createQuery({
      pollType: 'SINGLE_CHOICE',

      pollStatus: 'CLOSED',

      from: '2026-12-01T00:00:00Z',

      to: '2026-12-31T23:59:59Z',

      topLimit: 3,
    });

    const parameters = [
      sessionId,

      query.pollType,

      query.pollStatus,

      query.from,

      query.to,
    ];

    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        query,
      );

    expect(manager.query)
      .toHaveBeenCalledWith(
        SESSION_ANALYTICS_SUMMARY_QUERY,
        parameters,
      );

    expect(manager.query)
      .toHaveBeenCalledWith(
        SESSION_POLL_ANALYTICS_QUERY,
        [...parameters, 10, 0],
      );

    expect(manager.query)
      .toHaveBeenCalledWith(
        SESSION_TOP_SCORERS_QUERY,
        [...parameters, 3],
      );

    expect(result.filters).toEqual({
      pollType: query.pollType,

      pollStatus: query.pollStatus,

      from: query.from,

      to: query.to,

      topLimit: 3,
    });
  });

  // ====================================================
  // SAU16: EMPTY SESSION
  // ====================================================

  it('SAU16: should handle empty analytics', async () => {
    manager.query.mockResolvedValueOnce([
      {
        ...emptySummaryRow,

        totalParticipants: '0',
      },
    ]);

    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.summary).toEqual({
      totalParticipants: 0,

      activeParticipants: 0,

      inactiveParticipants: 0,

      totalPolls: 0,

      totalResponses: 0,

      eligibleResponseOpportunities: 0,

      overallParticipationRate: 0,
    });

    expect(result.polls).toEqual([]);

    expect(result.topScorers).toEqual([]);

    expect(result.meta.totalPages).toBe(0);

    expect(manager.query)
      .toHaveBeenCalledTimes(1);
  });

  // ====================================================
  // SAU17: EMPTY RESPONSE TIMES
  // ====================================================

  it('SAU17: should preserve null response time statistics', async () => {
    manager.query.mockResolvedValueOnce([
      emptySummaryRow,
    ]);

    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.responseTime).toEqual({
      minimumMs: null,

      maximumMs: null,

      averageMs: null,
    });

    expect(result.quiz.accuracyRate).toBe(0);

    expect(
      result.quiz.averageScorePerResponse,
    ).toBeNull();
  });

  // ====================================================
  // SAU18: SKIP TOP SCORERS QUERY
  // ====================================================

  it('SAU18: should skip ranking when no quizzes match', async () => {
    manager.query.mockResolvedValueOnce([
      {
        ...summaryRow,

        totalQuizPolls: '0',

        totalQuizResponses: '0',

        correctResponses: '0',

        incorrectResponses: '0',

        maximumPossibleScore: '0',

        totalAwardedScore: '0',

        averageScorePerResponse: null,
      },
    ]);

    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(result.topScorers).toEqual([]);

    expect(manager.query)
      .toHaveBeenCalledTimes(2);

    expect(manager.query)
      .not.toHaveBeenCalledWith(
        SESSION_TOP_SCORERS_QUERY,
        expect.any(Array),
      );
  });

  // ====================================================
  // SAU19: PAGE OUT OF RANGE
  // ====================================================

  it('SAU19: should skip poll query for out-of-range page', async () => {
    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery({
          page: 10,
          limit: 10,
        }),
      );

    expect(result.polls).toEqual([]);

    expect(result.meta.total).toBe(5);

    expect(manager.query)
      .toHaveBeenCalledTimes(2);

    expect(manager.query)
      .not.toHaveBeenCalledWith(
        SESSION_POLL_ANALYTICS_QUERY,
        expect.any(Array),
      );
  });

  // ====================================================
  // SAU20: NON-QUIZ POLL
  // ====================================================

  it('SAU20: should return null accuracy for non-quiz polls', async () => {
    manager.query
      .mockResolvedValueOnce([summaryRow])
      .mockResolvedValueOnce([
        {
          ...pollRow,

          type: 'RATING',

          isQuiz: false,

          correctResponses: '0',
        },
      ]);

    const result =
      await service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      );

    expect(
      result.polls[0].quizAccuracyRate,
    ).toBeNull();
  });

  // ====================================================
  // SAU21: INVALID PAGE
  // ====================================================

  it('SAU21: should reject invalid page values', async () => {
    for (const page of [
      0,
      -1,
      1.5,
      100001,
      NaN,
    ]) {
      await expect(
        service.getSessionAnalytics(
          sessionId,
          host,
          createQuery({ page }),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }

    expect(dataSource.transaction)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU22: INVALID LIMIT
  // ====================================================

  it('SAU22: should reject invalid page limits', async () => {
    for (const limit of [
      0,
      -1,
      2.5,
      101,
    ]) {
      await expect(
        service.getSessionAnalytics(
          sessionId,
          host,
          createQuery({ limit }),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }

    expect(dataSource.transaction)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU23: INVALID TOP LIMIT
  // ====================================================

  it('SAU23: should reject invalid top scorer limits', async () => {
    for (const topLimit of [
      0,
      -1,
      1.5,
      21,
    ]) {
      await expect(
        service.getSessionAnalytics(
          sessionId,
          host,
          createQuery({ topLimit }),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }

    expect(dataSource.transaction)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU24: INVALID DATE RANGE
  // ====================================================

  it('SAU24: should reject reversed date range', async () => {
    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery({
          from: '2026-12-31T00:00:00Z',

          to: '2026-12-01T00:00:00Z',
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(dataSource.transaction)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU25: INVALID TIMESTAMPS
  // ====================================================

  it('SAU25: should reject invalid timestamps', async () => {
    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery({
          from: 'invalid-date',
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery({
          to: 'invalid-date',
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(dataSource.transaction)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU26: FORBIDDEN ACCESS
  // ====================================================

  it('SAU26: should reject unauthorized session access', async () => {
    authorizationService.authorizeSession
      .mockRejectedValueOnce(
        new ForbiddenException(),
      );

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(manager.query)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU27: SESSION NOT FOUND
  // ====================================================

  it('SAU27: should propagate session not found error', async () => {
    authorizationService.authorizeSession
      .mockRejectedValueOnce(
        new NotFoundException(),
      );

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(manager.query)
      .not.toHaveBeenCalled();
  });

  // ====================================================
  // SAU28: MISSING SUMMARY ROW
  // ====================================================

  it('SAU28: should reject missing or duplicate summary rows', async () => {
    manager.query.mockResolvedValueOnce([]);

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );

    manager.query.mockResolvedValueOnce([
      summaryRow,
      summaryRow,
    ]);

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ====================================================
  // SAU29: INVALID DATABASE NUMERIC VALUES
  // ====================================================

  it('SAU29: should reject invalid database numeric values', async () => {
    for (const invalidValue of [
      'invalid',
      '-1',
      '1.5',
      '9007199254740992',
      'Infinity',
      null,
    ]) {
      manager.query.mockResolvedValueOnce([
        {
          ...summaryRow,

          totalPolls: invalidValue,
        },
      ]);

      await expect(
        service.getSessionAnalytics(
          sessionId,
          host,
          createQuery(),
        ),
      ).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    }
  });

  // ====================================================
  // SAU30: DATABASE FAILURE
  // ====================================================

  it('SAU30: should propagate database query failure', async () => {
    manager.query.mockRejectedValueOnce(
      new Error('Database unavailable'),
    );

    await expect(
      service.getSessionAnalytics(
        sessionId,
        host,
        createQuery(),
      ),
    ).rejects.toThrow(
      'Database unavailable',
    );
  });
});