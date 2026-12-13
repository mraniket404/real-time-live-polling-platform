import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import type { EntityManager } from 'typeorm';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import type {
  PollAnalytics,
  ResponseTimeStatistics,
  ResponseTimeQueryRow,
  QuizStatistics,
  QuizStatisticsQueryRow,
  ShortTextStatistics,
  ShortTextStatisticsQueryRow,
} from '../interfaces/poll-analytics.interface';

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

@Injectable()
export class PollAnalyticsService {
  constructor(
    private readonly dataSource: DataSource,

    private readonly analyticsAuthorizationService:
      AnalyticsAuthorizationService,

    private readonly pollResultsService:
      PollResultsService,
  ) {}

  // ==================================================
  // GET COMPLETE POLL ANALYTICS
  // ==================================================

  async getPollAnalytics(
    pollId: string,
    user: AuthenticatedUser,
  ): Promise<PollAnalytics> {
    return this.dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const context =
          await this.analyticsAuthorizationService.authorizePoll(
            manager,
            pollId,
            user,
            'HOST_ONLY',
          );

        const results =
          await this.pollResultsService.aggregatePollResults(
            manager,
            context,
          );

        const responseTime =
          await this.getResponseTimeStatistics(
            manager,
            pollId,
          );

        const quiz = context.poll.isQuiz
          ? await this.getQuizStatistics(
              manager,
              pollId,
              context.poll.points,
            )
          : null;

        const shortText =
          context.poll.type === 'SHORT_TEXT'
            ? await this.getShortTextStatistics(
                manager,
                pollId,
              )
            : null;

        return {
          ...results,

          unansweredParticipants: Math.max(
            0,
            results.totalParticipants -
              results.totalResponses,
          ),

          responseTime,

          quiz,

          shortText,

          generatedAt: new Date().toISOString(),
        };
      },
    );
  }

  // ==================================================
  // RESPONSE TIME STATISTICS
  // ==================================================

  private async getResponseTimeStatistics(
    manager: EntityManager,
    pollId: string,
  ): Promise<ResponseTimeStatistics> {
    const rows: ResponseTimeQueryRow[] =
      await manager.query(
        POLL_RESPONSE_TIME_QUERY,
        [pollId],
      );

    const row = this.requireRow(rows);

    return {
      minimumMs: this.toNullableNumber(
        row.minimumMs,
      ),

      maximumMs: this.toNullableNumber(
        row.maximumMs,
      ),

      averageMs: this.toNullableNumber(
        row.averageMs,
      ),
    };
  }

  // ==================================================
  // QUIZ STATISTICS
  // ==================================================

  private async getQuizStatistics(
    manager: EntityManager,
    pollId: string,
    maximumPoints: number,
  ): Promise<QuizStatistics> {
    const rows: QuizStatisticsQueryRow[] =
      await manager.query(
        POLL_QUIZ_STATISTICS_QUERY,
        [pollId],
      );

    const row = this.requireRow(rows);

    const correctResponses =
      this.toNonNegativeInteger(
        row.correctResponses,
      );

    const incorrectResponses =
      this.toNonNegativeInteger(
        row.incorrectResponses,
      );

    const totalResponses =
      correctResponses + incorrectResponses;

    return {
      maximumPoints,

      correctResponses,

      incorrectResponses,

      accuracyRate: this.calculatePercentage(
        correctResponses,
        totalResponses,
      ),

      averageScore: this.toNullableNumber(
        row.averageScore,
      ),

      minimumScore: this.toNullableInteger(
        row.minimumScore,
      ),

      maximumScore: this.toNullableInteger(
        row.maximumScore,
      ),

      totalScore: this.toNonNegativeInteger(
        row.totalScore,
      ),
    };
  }

  // ==================================================
  // SHORT TEXT STATISTICS
  // ==================================================

  private async getShortTextStatistics(
    manager: EntityManager,
    pollId: string,
  ): Promise<ShortTextStatistics> {
    const rows: ShortTextStatisticsQueryRow[] =
      await manager.query(
        POLL_SHORT_TEXT_STATISTICS_QUERY,
        [pollId],
      );

    const row = this.requireRow(rows);

    return {
      totalAnswers: this.toNonNegativeInteger(
        row.totalAnswers,
      ),

      minimumLength: this.toNullableInteger(
        row.minimumLength,
      ),

      maximumLength: this.toNullableInteger(
        row.maximumLength,
      ),

      averageLength: this.toNullableNumber(
        row.averageLength,
      ),
    };
  }

  // ==================================================
  // NUMERIC CONVERSION
  // ==================================================

  private toNonNegativeNumber(
    value: string | number,
  ): number {
    if (
      typeof value !== 'number' &&
      (
        typeof value !== 'string' ||
        !/^\d+(\.\d+)?$/.test(value)
      )
    ) {
      throw new InternalServerErrorException(
        'Invalid analytics numeric value',
      );
    }

    const result = Number(value);

    if (
      !Number.isFinite(result) ||
      result < 0 ||
      result > Number.MAX_SAFE_INTEGER
    ) {
      throw new InternalServerErrorException(
        'Invalid analytics numeric value',
      );
    }

    return result;
  }

  private toNonNegativeInteger(
    value: string | number,
  ): number {
    const result =
      this.toNonNegativeNumber(value);

    if (!Number.isSafeInteger(result)) {
      throw new InternalServerErrorException(
        'Invalid analytics integer value',
      );
    }

    return result;
  }

  private toNullableNumber(
    value: string | number | null,
  ): number | null {
    return value === null
      ? null
      : this.toNonNegativeNumber(value);
  }

  private toNullableInteger(
    value: string | number | null,
  ): number | null {
    return value === null
      ? null
      : this.toNonNegativeInteger(value);
  }

  // ==================================================
  // COMMON HELPERS
  // ==================================================

  private requireRow<T>(rows: T[]): T {
    const row = rows[0];

    if (!row) {
      throw new InternalServerErrorException(
        'Analytics query returned no result',
      );
    }

    return row;
  }

  private calculatePercentage(
    numerator: number,
    denominator: number,
  ): number {
    if (denominator === 0) {
      return 0;
    }

    return Number(
      (
        (numerator / denominator) *
        100
      ).toFixed(2),
    );
  }
}