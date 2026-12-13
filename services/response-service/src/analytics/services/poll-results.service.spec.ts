import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type {
  DataSource,
  EntityManager,
} from 'typeorm';

import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsPoll,
  AnalyticsSession,
} from '../interfaces/analytics-access.interface';

import type { AnalyticsAuthorizationService } from './analytics-authorization.service';

import { PollResultsService } from './poll-results.service';

describe('PollResultsService', () => {
  let service: PollResultsService;

  let manager: EntityManager;

  let query: jest.Mock;

  let transaction: jest.Mock;

  let authorizePoll: jest.Mock;

  const host: AuthenticatedUser = {
    userId: '11111111-1111-4111-8111-111111111111',
    role: UserRole.HOST,
    expiresAt: Date.now() + 900000,
  };

  const session: AnalyticsSession = {
    id: '22222222-2222-4222-8222-222222222222',
    hostId: host.userId,
    title: 'JavaScript Workshop',
    status: 'LIVE',
  };

  const poll: AnalyticsPoll = {
    id: '33333333-3333-4333-8333-333333333333',
    sessionId: session.id,
    question: 'Which framework do you prefer?',
    type: 'SINGLE_CHOICE',
    status: 'OPEN',
    isQuiz: false,
    points: 0,
    ratingMin: null,
    ratingMax: null,
    openedAt: new Date('2026-12-13T09:00:00Z'),
    closedAt: null,
  };

  const ratingPoll: AnalyticsPoll = {
    ...poll,
    type: 'RATING',
    question: 'Rate this session',
    ratingMin: 1,
    ratingMax: 5,
  };

  const shortTextPoll: AnalyticsPoll = {
    ...poll,
    type: 'SHORT_TEXT',
    question: 'Share your feedback',
  };

  beforeEach(() => {
    query = jest.fn();

    manager = {
      query,
    } as unknown as EntityManager;

    transaction = jest.fn(
      async (
        _isolationLevel: string,
        callback: (
          entityManager: EntityManager,
        ) => Promise<unknown>,
      ) => callback(manager),
    );

    authorizePoll = jest.fn().mockResolvedValue({
      session,
      poll,
    });

    const dataSource = {
      transaction,
    } as unknown as DataSource;

    const authorizationService = {
      authorizePoll,
    } as unknown as AnalyticsAuthorizationService;

    service = new PollResultsService(
      dataSource,
      authorizationService,
    );
  });

  function mockPoll(
    selectedPoll: AnalyticsPoll,
  ): void {
    authorizePoll.mockResolvedValue({
      session,
      poll: selectedPoll,
    });
  }

  function mockCounts(
    responses: number,
    participants: number,
  ): void {
    query
      .mockResolvedValueOnce([
        { count: String(responses) },
      ])
      .mockResolvedValueOnce([
        { count: String(participants) },
      ]);
  }

  it('PR01: calculates single choice results', async () => {
    mockCounts(10, 20);

    query.mockResolvedValueOnce([
      {
        optionId: 'option-1',
        text: 'React',
        position: 1,
        votes: '7',
      },
      {
        optionId: 'option-2',
        text: 'Angular',
        position: 2,
        votes: '3',
      },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.totalResponses).toBe(10);

    expect(result.totalParticipants).toBe(20);

    expect(result.participationRate).toBe(50);

    expect(result.options).toEqual([
      {
        optionId: 'option-1',
        text: 'React',
        position: 1,
        votes: 7,
        percentage: 70,
      },
      {
        optionId: 'option-2',
        text: 'Angular',
        position: 2,
        votes: 3,
        percentage: 30,
      },
    ]);

    expect(result.rating).toBeNull();
  });

  it('PR02: includes options with zero votes', async () => {
    mockCounts(5, 10);

    query.mockResolvedValueOnce([
      {
        optionId: 'option-1',
        text: 'React',
        position: 1,
        votes: '5',
      },
      {
        optionId: 'option-2',
        text: 'Vue',
        position: 2,
        votes: '0',
      },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.options?.[1]).toEqual({
      optionId: 'option-2',
      text: 'Vue',
      position: 2,
      votes: 0,
      percentage: 0,
    });
  });

  it('PR03: supports multiple choice percentages above 100 combined', async () => {
    mockPoll({
      ...poll,
      type: 'MULTIPLE_CHOICE',
    });

    mockCounts(10, 10);

    query.mockResolvedValueOnce([
      {
        optionId: 'option-1',
        text: 'React',
        position: 1,
        votes: '8',
      },
      {
        optionId: 'option-2',
        text: 'Node.js',
        position: 2,
        votes: '7',
      },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.options?.[0]?.percentage).toBe(80);

    expect(result.options?.[1]?.percentage).toBe(70);

    const totalPercentage =
      result.options?.reduce(
        (sum, option) =>
          sum + option.percentage,
        0,
      );

    expect(totalPercentage).toBe(150);
  });

  it('PR04: calculates weighted rating average', async () => {
    mockPoll(ratingPoll);

    mockCounts(10, 20);

    query.mockResolvedValueOnce([
      { rating: 3, count: '2' },
      { rating: 4, count: '4' },
      { rating: 5, count: '4' },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.rating?.average).toBe(4.2);

    expect(result.rating?.min).toBe(1);

    expect(result.rating?.max).toBe(5);

    expect(result.options).toBeNull();
  });

  it('PR05: includes all rating values', async () => {
    mockPoll(ratingPoll);

    mockCounts(5, 10);

    query.mockResolvedValueOnce([
      { rating: 5, count: '5' },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.rating?.distribution).toEqual([
      { rating: 1, count: 0, percentage: 0 },
      { rating: 2, count: 0, percentage: 0 },
      { rating: 3, count: 0, percentage: 0 },
      { rating: 4, count: 0, percentage: 0 },
      { rating: 5, count: 5, percentage: 100 },
    ]);
  });

  it('PR06: returns null average for empty rating polls', async () => {
    mockPoll(ratingPoll);

    mockCounts(0, 10);

    query.mockResolvedValueOnce([]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.rating?.average).toBeNull();

    expect(result.rating?.distribution).toHaveLength(5);

    expect(
      result.rating?.distribution.every(
        (item) =>
          item.count === 0 &&
          item.percentage === 0,
      ),
    ).toBe(true);
  });

  it('PR07: does not expose raw short text answers', async () => {
    mockPoll(shortTextPoll);

    mockCounts(4, 10);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.totalResponses).toBe(4);

    expect(result.participationRate).toBe(40);

    expect(result.options).toBeNull();

    expect(result.rating).toBeNull();

    expect(result).not.toHaveProperty('answers');

    expect(result).not.toHaveProperty('textAnswer');

    expect(query).toHaveBeenCalledTimes(2);
  });

  it('PR08: handles zero participants safely', async () => {
    mockPoll(shortTextPoll);

    mockCounts(0, 0);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.participationRate).toBe(0);

    expect(Number.isNaN(
      result.participationRate,
    )).toBe(false);
  });

  it('PR09: returns zero percentages for empty choice polls', async () => {
    mockCounts(0, 20);

    query.mockResolvedValueOnce([
      {
        optionId: 'option-1',
        text: 'React',
        position: 1,
        votes: '0',
      },
      {
        optionId: 'option-2',
        text: 'Vue',
        position: 2,
        votes: '0',
      },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.participationRate).toBe(0);

    expect(
      result.options?.every(
        (option) => option.percentage === 0,
      ),
    ).toBe(true);
  });

  it('PR10: rounds participation rate to two decimals', async () => {
    mockPoll(shortTextPoll);

    mockCounts(2, 3);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.participationRate).toBe(66.67);
  });

  it('PR11: uses poll closing time for participant eligibility', async () => {
    const closedAt = new Date(
      '2026-12-13T10:00:00Z',
    );

    mockPoll({
      ...shortTextPoll,
      status: 'CLOSED',
      closedAt,
    });

    mockCounts(8, 10);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.participationRate).toBe(80);

    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining(
        'joined_at <= COALESCE',
      ),
      [session.id, closedAt],
    );
  });

  it('PR12: returns zero eligible participants for draft polls', async () => {
    mockPoll({
      ...shortTextPoll,
      status: 'DRAFT',
      openedAt: null,
    });

    query.mockResolvedValueOnce([
      { count: '0' },
    ]);

    const result = await service.getPollResults(
      poll.id,
      host,
    );

    expect(result.totalParticipants).toBe(0);

    expect(result.participationRate).toBe(0);

    expect(query).toHaveBeenCalledTimes(1);
  });

  it('PR13: rejects unauthorized access before aggregation', async () => {
    authorizePoll.mockRejectedValueOnce(
      new ForbiddenException('Access denied'),
    );

    await expect(
      service.getPollResults(poll.id, host),
    ).rejects.toThrow(ForbiddenException);

    expect(query).not.toHaveBeenCalled();
  });

  it('PR14: rejects missing polls', async () => {
    authorizePoll.mockRejectedValueOnce(
      new NotFoundException('Poll not found'),
    );

    await expect(
      service.getPollResults(poll.id, host),
    ).rejects.toThrow(NotFoundException);

    expect(query).not.toHaveBeenCalled();
  });

  it('PR15: uses repeatable read transaction isolation', async () => {
    mockPoll(shortTextPoll);

    mockCounts(1, 2);

    await service.getPollResults(
      poll.id,
      host,
    );

    expect(transaction).toHaveBeenCalledWith(
      'REPEATABLE READ',
      expect.any(Function),
    );

    expect(authorizePoll).toHaveBeenCalledWith(
      manager,
      poll.id,
      host,
      'AGGREGATE',
    );
  });

  it('PR16: rejects invalid rating configuration', async () => {
    mockPoll({
      ...ratingPoll,
      ratingMin: 5,
      ratingMax: 1,
    });

    mockCounts(0, 10);

    await expect(
      service.getPollResults(poll.id, host),
    ).rejects.toThrow(
      'Invalid rating poll configuration',
    );
  });
});