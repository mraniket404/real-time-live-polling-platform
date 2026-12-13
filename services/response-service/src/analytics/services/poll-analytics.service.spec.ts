import {
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { Test } from '@nestjs/testing';

import { DataSource } from 'typeorm';

import {
  UserRole,
} from '../../auth/enums/user-role.enum';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsPollContext,
} from '../interfaces/analytics-access.interface';

import type {
  PollResults,
} from '../interfaces/poll-results.interface';

import {
  POLL_RESPONSE_TIME_QUERY,
  POLL_QUIZ_STATISTICS_QUERY,
  POLL_SHORT_TEXT_STATISTICS_QUERY,
} from '../queries/poll-analytics.queries';

import {
  AnalyticsAuthorizationService,
} from './analytics-authorization.service';

import {
  PollResultsService,
} from './poll-results.service';

import {
  PollAnalyticsService,
} from './poll-analytics.service';

describe('PollAnalyticsService', () => {
  let service: PollAnalyticsService;

  const sessionId =
    '00000000-0000-4000-8000-000000000001';

  const pollId =
    '00000000-0000-4000-8000-000000000002';

  const hostId =
    '00000000-0000-4000-8000-000000000003';

  const host: AuthenticatedUser = {
    userId: hostId,

    role: UserRole.HOST,

    expiresAt: Date.now() + 900000,
  };

  const manager = {
    query: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(),
  };

  const authorizationService = {
    authorizePoll: jest.fn(),
  };

  const pollResultsService = {
    aggregatePollResults: jest.fn(),
  };

  let context: AnalyticsPollContext;

  let baseResults: PollResults;

  const responseTimeRow = {
    minimumMs: '1000.00',

    maximumMs: '9000.00',

    averageMs: '4500.50',
  };

  const quizRow = {
    correctResponses: '6',

    incorrectResponses: '2',

    averageScore: '7.50',

    minimumScore: '0',

    maximumScore: '10',

    totalScore: '60',
  };

  const shortTextRow = {
    totalAnswers: '8',

    minimumLength: '5',

    maximumLength: '100',

    averageLength: '35.50',
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    context = {
      session: {
        id: sessionId,

        hostId,

        title: 'Analytics Test Session',

        status: 'LIVE',
      },

      poll: {
        id: pollId,

        sessionId,

        question: 'What is Apache Kafka?',

        type: 'SINGLE_CHOICE',

        status: 'CLOSED',

        isQuiz: true,

        points: 10,

        ratingMin: null,

        ratingMax: null,

        openedAt: new Date(
          '2026-12-13T10:00:00Z',
        ),

        closedAt: new Date(
          '2026-12-13T10:05:00Z',
        ),
      },
    };

    baseResults = {
      pollId,

      sessionId,

      question: context.poll.question,

      type: 'SINGLE_CHOICE',

      status: 'CLOSED',

      isQuiz: true,

      totalResponses: 8,

      totalParticipants: 10,

      participationRate: 80,

      options: [],

      rating: null,

      generatedAt: new Date().toISOString(),
    };

    dataSource.transaction.mockImplementation(
      async (
        _isolationLevel: string,
        callback: (
          entityManager: typeof manager,
        ) => Promise<unknown>,
      ) => callback(manager),
    );

    authorizationService.authorizePoll
      .mockResolvedValue(context);

    pollResultsService.aggregatePollResults
      .mockResolvedValue(baseResults);

    manager.query.mockImplementation(
      async (query: string) => {
        if (query === POLL_RESPONSE_TIME_QUERY) {
          return [responseTimeRow];
        }

        if (query === POLL_QUIZ_STATISTICS_QUERY) {
          return [quizRow];
        }

        if (
          query ===
          POLL_SHORT_TEXT_STATISTICS_QUERY
        ) {
          return [shortTextRow];
        }

        throw new Error('Unexpected SQL query');
      },
    );

    const moduleRef =
      await Test.createTestingModule({
        providers: [
          PollAnalyticsService,

          {
            provide: DataSource,
            useValue: dataSource,
          },

          {
            provide:
              AnalyticsAuthorizationService,

            useValue: authorizationService,
          },

          {
            provide: PollResultsService,

            useValue: pollResultsService,
          },
        ],
      }).compile();

    service = moduleRef.get(
      PollAnalyticsService,
    );
  });

  // ==================================================
  // POLL TYPE CONFIGURATION HELPER
  // ==================================================

  function configureNonQuizPoll(
    type:
      | 'SINGLE_CHOICE'
      | 'MULTIPLE_CHOICE'
      | 'RATING'
      | 'SHORT_TEXT',
  ): void {
    context = {
      ...context,

      poll: {
        ...context.poll,

        type,

        isQuiz: false,

        points: 0,

        ratingMin: type === 'RATING' ? 1 : null,

        ratingMax: type === 'RATING' ? 5 : null,
      },
    };

    baseResults = {
      ...baseResults,

      type,

      isQuiz: false,

      options:
        type === 'RATING' ||
        type === 'SHORT_TEXT'
          ? null
          : [],
    };

    authorizationService.authorizePoll
      .mockResolvedValue(context);

    pollResultsService.aggregatePollResults
      .mockResolvedValue(baseResults);
  }

  // ==================================================
  // PA01: COMPLETE ANALYTICS
  // ==================================================

  it('PA01: returns complete poll analytics', async () => {
    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.pollId).toBe(pollId);

    expect(result.sessionId).toBe(sessionId);

    expect(result.totalResponses).toBe(8);

    expect(result.totalParticipants).toBe(10);

    expect(result.participationRate).toBe(80);

    expect(result.unansweredParticipants).toBe(2);

    expect(result.responseTime).toBeDefined();

    expect(result.quiz).not.toBeNull();

    expect(result.shortText).toBeNull();

    expect(
      Number.isNaN(Date.parse(result.generatedAt)),
    ).toBe(false);
  });

  // ==================================================
  // PA02: TRANSACTION
  // ==================================================

  it('PA02: uses one REPEATABLE READ transaction', async () => {
    await service.getPollAnalytics(
      pollId,
      host,
    );

    expect(dataSource.transaction)
      .toHaveBeenCalledTimes(1);

    expect(dataSource.transaction)
      .toHaveBeenCalledWith(
        'REPEATABLE READ',
        expect.any(Function),
      );
  });

  // ==================================================
  // PA03: AUTHORIZATION
  // ==================================================

  it('PA03: requires HOST_ONLY authorization', async () => {
    await service.getPollAnalytics(
      pollId,
      host,
    );

    expect(
      authorizationService.authorizePoll,
    ).toHaveBeenCalledWith(
      manager,
      pollId,
      host,
      'HOST_ONLY',
    );
  });

  // ==================================================
  // PA04: SHARED AGGREGATION
  // ==================================================

  it('PA04: reuses the same transaction manager', async () => {
    await service.getPollAnalytics(
      pollId,
      host,
    );

    expect(
      pollResultsService.aggregatePollResults,
    ).toHaveBeenCalledTimes(1);

    expect(
      pollResultsService.aggregatePollResults,
    ).toHaveBeenCalledWith(
      manager,
      context,
    );

    expect(manager.query)
      .toHaveBeenCalledWith(
        POLL_RESPONSE_TIME_QUERY,
        [pollId],
      );

    expect(manager.query)
      .toHaveBeenCalledWith(
        POLL_QUIZ_STATISTICS_QUERY,
        [pollId],
      );
  });

  // ==================================================
  // PA05: UNANSWERED PARTICIPANTS
  // ==================================================

  it('PA05: calculates unanswered participants', async () => {
    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(
      result.unansweredParticipants,
    ).toBe(2);
  });

  // ==================================================
  // PA06: ZERO RESPONSES
  // ==================================================

  it('PA06: handles zero responses', async () => {
    configureNonQuizPoll('SINGLE_CHOICE');

    pollResultsService.aggregatePollResults
      .mockResolvedValue({
        ...baseResults,

        totalResponses: 0,

        participationRate: 0,
      });

    manager.query.mockResolvedValueOnce([
      {
        minimumMs: null,

        maximumMs: null,

        averageMs: null,
      },
    ]);

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.totalResponses).toBe(0);

    expect(result.participationRate).toBe(0);

    expect(
      result.unansweredParticipants,
    ).toBe(10);

    expect(result.responseTime).toEqual({
      minimumMs: null,

      maximumMs: null,

      averageMs: null,
    });
  });

  // ==================================================
  // PA07: RESPONSE TIME
  // ==================================================

  it('PA07: converts response time statistics', async () => {
    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.responseTime).toEqual({
      minimumMs: 1000,

      maximumMs: 9000,

      averageMs: 4500.5,
    });
  });

  // ==================================================
  // PA08: QUIZ ACCURACY
  // ==================================================

  it('PA08: calculates quiz accuracy', async () => {
    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.quiz?.correctResponses).toBe(6);

    expect(result.quiz?.incorrectResponses).toBe(2);

    expect(result.quiz?.accuracyRate).toBe(75);
  });

  // ==================================================
  // PA09: QUIZ SCORE
  // ==================================================

  it('PA09: returns quiz score statistics', async () => {
    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.quiz).toEqual({
      maximumPoints: 10,

      correctResponses: 6,

      incorrectResponses: 2,

      accuracyRate: 75,

      averageScore: 7.5,

      minimumScore: 0,

      maximumScore: 10,

      totalScore: 60,
    });
  });

  // ==================================================
  // PA10: EMPTY QUIZ
  // ==================================================

  it('PA10: handles quiz without responses', async () => {
    pollResultsService.aggregatePollResults
      .mockResolvedValue({
        ...baseResults,

        totalResponses: 0,

        participationRate: 0,
      });

    manager.query
      .mockResolvedValueOnce([
        {
          minimumMs: null,

          maximumMs: null,

          averageMs: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          correctResponses: '0',

          incorrectResponses: '0',

          averageScore: null,

          minimumScore: null,

          maximumScore: null,

          totalScore: '0',
        },
      ]);

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.quiz).toEqual({
      maximumPoints: 10,

      correctResponses: 0,

      incorrectResponses: 0,

      accuracyRate: 0,

      averageScore: null,

      minimumScore: null,

      maximumScore: null,

      totalScore: 0,
    });
  });

  // ==================================================
  // PA11: NON-QUIZ
  // ==================================================

  it('PA11: skips quiz query for non-quiz polls', async () => {
    configureNonQuizPoll('SINGLE_CHOICE');

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.quiz).toBeNull();

    expect(manager.query)
      .not.toHaveBeenCalledWith(
        POLL_QUIZ_STATISTICS_QUERY,
        expect.anything(),
      );

    expect(manager.query)
      .toHaveBeenCalledTimes(1);
  });

  // ==================================================
  // PA12: SHORT TEXT
  // ==================================================

  it('PA12: returns short-text statistics', async () => {
    configureNonQuizPoll('SHORT_TEXT');

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.shortText).toEqual({
      totalAnswers: 8,

      minimumLength: 5,

      maximumLength: 100,

      averageLength: 35.5,
    });

    expect(result.quiz).toBeNull();

    expect(manager.query)
      .toHaveBeenCalledWith(
        POLL_SHORT_TEXT_STATISTICS_QUERY,
        [pollId],
      );
  });

  // ==================================================
  // PA13: EMPTY SHORT TEXT
  // ==================================================

  it('PA13: handles empty short-text polls', async () => {
    configureNonQuizPoll('SHORT_TEXT');

    pollResultsService.aggregatePollResults
      .mockResolvedValue({
        ...baseResults,

        totalResponses: 0,

        participationRate: 0,
      });

    manager.query
      .mockResolvedValueOnce([
        {
          minimumMs: null,

          maximumMs: null,

          averageMs: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          totalAnswers: '0',

          minimumLength: null,

          maximumLength: null,

          averageLength: null,
        },
      ]);

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.shortText).toEqual({
      totalAnswers: 0,

      minimumLength: null,

      maximumLength: null,

      averageLength: null,
    });
  });

  // ==================================================
  // PA14: RATING POLL
  // ==================================================

  it('PA14: preserves rating distribution', async () => {
    configureNonQuizPoll('RATING');

    const rating = {
      min: 1,

      max: 5,

      average: 4.5,

      distribution: [
        { rating: 1, count: 0, percentage: 0 },
        { rating: 2, count: 0, percentage: 0 },
        { rating: 3, count: 0, percentage: 0 },
        { rating: 4, count: 4, percentage: 50 },
        { rating: 5, count: 4, percentage: 50 },
      ],
    };

    pollResultsService.aggregatePollResults
      .mockResolvedValue({
        ...baseResults,
        rating,
      });

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.rating).toEqual(rating);

    expect(result.quiz).toBeNull();

    expect(result.shortText).toBeNull();

    expect(manager.query)
      .toHaveBeenCalledTimes(1);
  });

  // ==================================================
  // PA15: MULTIPLE CHOICE
  // ==================================================

  it('PA15: preserves multiple-choice results', async () => {
    configureNonQuizPoll('MULTIPLE_CHOICE');

    const options = [
      {
        optionId: 'option-1',

        text: 'Kafka',

        position: 1,

        votes: 8,

        percentage: 100,
      },

      {
        optionId: 'option-2',

        text: 'PostgreSQL',

        position: 2,

        votes: 4,

        percentage: 50,
      },
    ];

    pollResultsService.aggregatePollResults
      .mockResolvedValue({
        ...baseResults,
        options,
      });

    const result =
      await service.getPollAnalytics(
        pollId,
        host,
      );

    expect(result.options).toEqual(options);

    expect(result.quiz).toBeNull();

    expect(result.shortText).toBeNull();
  });

  // ==================================================
  // PA16: FORBIDDEN
  // ==================================================

  it('PA16: rejects unauthorized access', async () => {
    authorizationService.authorizePoll
      .mockRejectedValueOnce(
        new ForbiddenException(),
      );

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(
      pollResultsService.aggregatePollResults,
    ).not.toHaveBeenCalled();

    expect(manager.query)
      .not.toHaveBeenCalled();
  });

  // ==================================================
  // PA17: NOT FOUND
  // ==================================================

  it('PA17: handles missing poll', async () => {
    authorizationService.authorizePoll
      .mockRejectedValueOnce(
        new NotFoundException(),
      );

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(manager.query)
      .not.toHaveBeenCalled();
  });

  // ==================================================
  // PA18: INVALID NUMERIC VALUE
  // ==================================================

  it('PA18: rejects invalid numeric values', async () => {
    manager.query.mockResolvedValueOnce([
      {
        ...responseTimeRow,

        averageMs: 'invalid',
      },
    ]);

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ==================================================
  // PA19: NEGATIVE RESPONSE TIME
  // ==================================================

  it('PA19: rejects negative response time', async () => {
    manager.query.mockResolvedValueOnce([
      {
        ...responseTimeRow,

        minimumMs: '-100',
      },
    ]);

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ==================================================
  // PA20: MISSING QUERY ROW
  // ==================================================

  it('PA20: rejects missing aggregation row', async () => {
    manager.query.mockResolvedValueOnce([]);

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  // ==================================================
  // PA21: DATABASE FAILURE
  // ==================================================

  it('PA21: propagates database failures', async () => {
    manager.query.mockRejectedValueOnce(
      new Error('Database unavailable'),
    );

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toThrow(
      'Database unavailable',
    );
  });

  // ==================================================
  // PA22: SAFE INTEGER VALIDATION
  // ==================================================

  it('PA22: rejects unsafe integer values', async () => {
    manager.query
      .mockResolvedValueOnce([
        responseTimeRow,
      ])
      .mockResolvedValueOnce([
        {
          ...quizRow,

          totalScore: '9007199254740992',
        },
      ]);

    await expect(
      service.getPollAnalytics(
        pollId,
        host,
      ),
    ).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});