import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import type { EntityManager } from 'typeorm';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import type {
  SessionAnalyticsQueryDto,
} from '../dto/session-analytics-query.dto';

import type {
  LeaderboardEntry,
} from '../interfaces/leaderboard.interface';

import type {
  SessionAnalyticsResponse,
  SessionAnalyticsSummaryRow,
  SessionPollAnalyticsRow,
  SessionPollAnalytics,
} from '../interfaces/session-analytics.interface';

import {
  SESSION_ANALYTICS_SUMMARY_QUERY,
  SESSION_POLL_ANALYTICS_QUERY,
  SESSION_TOP_SCORERS_QUERY,
} from '../queries/session-analytics.queries';

import {
  AnalyticsAuthorizationService,
} from './analytics-authorization.service';

// ======================================================
// QUERY PARAMETER TYPE
// ======================================================

type AnalyticsQueryParameter =
  | string
  | number
  | null;

// ======================================================
// RAW TOP SCORER DATABASE ROW
// ======================================================

interface TopScorerRow {
  rank: string;

  participantId: string;

  participantName: string;

  totalScore: string;

  attemptedQuestions: string;

  correctAnswers: string;

  averageResponseTimeMs: string | null;
}

@Injectable()
export class SessionAnalyticsService {
  constructor(
    private readonly dataSource: DataSource,

    private readonly authorizationService:
      AnalyticsAuthorizationService,
  ) {}

  // ====================================================
  // GET COMPLETE SESSION ANALYTICS
  // ====================================================

  async getSessionAnalytics(
    sessionId: string,
    user: AuthenticatedUser,
    query: SessionAnalyticsQueryDto,
  ): Promise<SessionAnalyticsResponse> {
    this.validateQuery(query);

    return this.dataSource.transaction(
      'REPEATABLE READ',

      async (manager) => {
        // ----------------------------------------------
        // 1. AUTHORIZE HOST
        // ----------------------------------------------

        const session =
          await this.authorizationService.authorizeSession(
            manager,
            sessionId,
            user,
            'HOST_ONLY',
          );

        // ----------------------------------------------
        // 2. PREPARE QUERY PARAMETERS
        // ----------------------------------------------

        const parameters =
          this.createQueryParameters(
            sessionId,
            query,
          );

        // ----------------------------------------------
        // 3. FETCH SESSION SUMMARY
        // ----------------------------------------------

        const summary =
          await this.getSummary(
            manager,
            parameters,
          );

        // ----------------------------------------------
        // 4. FETCH PAGINATED POLL ANALYTICS
        // ----------------------------------------------

        const totalPolls =
          this.toNonNegativeInteger(
            summary.totalPolls,
          );

        const offset =
          (query.page - 1) * query.limit;

        const polls =
          offset >= totalPolls
            ? []
            : await this.getPollAnalytics(
                manager,
                parameters,
                query.limit,
                offset,
              );

        // ----------------------------------------------
        // 5. FETCH TOP SCORERS
        // ----------------------------------------------

        const totalQuizPolls =
          this.toNonNegativeInteger(
            summary.totalQuizPolls,
          );

        const topScorers =
          totalQuizPolls === 0
            ? []
            : await this.getTopScorers(
                manager,
                parameters,
                query.topLimit,
              );

        // ----------------------------------------------
        // 6. CONVERT SUMMARY VALUES
        // ----------------------------------------------

        const totalParticipants =
          this.toNonNegativeInteger(
            summary.totalParticipants,
          );

        const activeParticipants =
          this.toNonNegativeInteger(
            summary.activeParticipants,
          );

        const totalResponses =
          this.toNonNegativeInteger(
            summary.totalResponses,
          );

        const eligibleResponseOpportunities =
          this.toNonNegativeInteger(
            summary.eligibleResponseOpportunities,
          );

        const totalQuizResponses =
          this.toNonNegativeInteger(
            summary.totalQuizResponses,
          );

        const correctResponses =
          this.toNonNegativeInteger(
            summary.correctResponses,
          );

        const incorrectResponses =
          this.toNonNegativeInteger(
            summary.incorrectResponses,
          );

        // ----------------------------------------------
        // 7. BUILD COMPLETE RESPONSE
        // ----------------------------------------------

        return {
          sessionId: session.id,

          sessionTitle: session.title,

          sessionStatus: session.status,

          filters: {
            pollType: query.pollType ?? null,

            pollStatus: query.pollStatus ?? null,

            from: query.from ?? null,

            to: query.to ?? null,

            topLimit: query.topLimit,
          },

          summary: {
            totalParticipants,

            activeParticipants,

            inactiveParticipants: Math.max(
              0,
              totalParticipants - activeParticipants,
            ),

            totalPolls,

            totalResponses,

            eligibleResponseOpportunities,

            overallParticipationRate:
              this.calculatePercentage(
                totalResponses,
                eligibleResponseOpportunities,
              ),
          },

          pollTypeDistribution: {
            singleChoice:
              this.toNonNegativeInteger(
                summary.singleChoice,
              ),

            multipleChoice:
              this.toNonNegativeInteger(
                summary.multipleChoice,
              ),

            rating:
              this.toNonNegativeInteger(
                summary.rating,
              ),

            shortText:
              this.toNonNegativeInteger(
                summary.shortText,
              ),
          },

          pollStatusDistribution: {
            draft:
              this.toNonNegativeInteger(
                summary.draft,
              ),

            open:
              this.toNonNegativeInteger(
                summary.open,
              ),

            closed:
              this.toNonNegativeInteger(
                summary.closed,
              ),
          },

          responseTime: {
            minimumMs:
              this.toNullableNumber(
                summary.minimumMs,
              ),

            maximumMs:
              this.toNullableNumber(
                summary.maximumMs,
              ),

            averageMs:
              this.toNullableNumber(
                summary.averageMs,
              ),
          },

          quiz: {
            totalQuizPolls,

            totalQuizResponses,

            correctResponses,

            incorrectResponses,

            accuracyRate:
              this.calculatePercentage(
                correctResponses,
                totalQuizResponses,
              ),

            maximumPossibleScore:
              this.toNonNegativeInteger(
                summary.maximumPossibleScore,
              ),

            totalAwardedScore:
              this.toNonNegativeInteger(
                summary.totalAwardedScore,
              ),

            averageScorePerResponse:
              this.toNullableNumber(
                summary.averageScorePerResponse,
              ),
          },

          topScorers,

          polls,

          meta: {
            page: query.page,

            limit: query.limit,

            total: totalPolls,

            totalPages: Math.ceil(
              totalPolls / query.limit,
            ),
          },

          generatedAt:
            new Date().toISOString(),
        };
      },
    );
  }

  // ====================================================
  // VALIDATE QUERY PARAMETERS
  // ====================================================

  private validateQuery(
    query: SessionAnalyticsQueryDto,
  ): void {
    if (
      !Number.isSafeInteger(query.page) ||
      query.page < 1 ||
      query.page > 100000
    ) {
      throw new BadRequestException(
        'page must be an integer between 1 and 100000',
      );
    }

    if (
      !Number.isSafeInteger(query.limit) ||
      query.limit < 1 ||
      query.limit > 100
    ) {
      throw new BadRequestException(
        'limit must be an integer between 1 and 100',
      );
    }

    if (
      !Number.isSafeInteger(query.topLimit) ||
      query.topLimit < 1 ||
      query.topLimit > 20
    ) {
      throw new BadRequestException(
        'topLimit must be an integer between 1 and 20',
      );
    }

    const fromTimestamp =
      query.from === undefined
        ? null
        : Date.parse(query.from);

    const toTimestamp =
      query.to === undefined
        ? null
        : Date.parse(query.to);

    if (
      fromTimestamp !== null &&
      !Number.isFinite(fromTimestamp)
    ) {
      throw new BadRequestException(
        'Invalid from timestamp',
      );
    }

    if (
      toTimestamp !== null &&
      !Number.isFinite(toTimestamp)
    ) {
      throw new BadRequestException(
        'Invalid to timestamp',
      );
    }

    if (
      fromTimestamp !== null &&
      toTimestamp !== null &&
      fromTimestamp > toTimestamp
    ) {
      throw new BadRequestException(
        'from must be earlier than or equal to to',
      );
    }
  }

  // ====================================================
  // CREATE SHARED QUERY PARAMETERS
  // ====================================================

  private createQueryParameters(
    sessionId: string,
    query: SessionAnalyticsQueryDto,
  ): AnalyticsQueryParameter[] {
    return [
      sessionId,

      query.pollType ?? null,

      query.pollStatus ?? null,

      query.from ?? null,

      query.to ?? null,
    ];
  }

  // ====================================================
  // FETCH SESSION SUMMARY
  // ====================================================

  private async getSummary(
    manager: EntityManager,
    parameters: AnalyticsQueryParameter[],
  ): Promise<SessionAnalyticsSummaryRow> {
    const rows =
      await manager.query<
        SessionAnalyticsSummaryRow[]
      >(
        SESSION_ANALYTICS_SUMMARY_QUERY,

        parameters,
      );

    if (rows.length !== 1) {
      throw new InternalServerErrorException(
        'Invalid session analytics summary',
      );
    }

    return rows[0];
  }

  // ====================================================
  // FETCH PAGINATED POLL ANALYTICS
  // ====================================================

  private async getPollAnalytics(
    manager: EntityManager,
    parameters: AnalyticsQueryParameter[],
    limit: number,
    offset: number,
  ): Promise<SessionPollAnalytics[]> {
    const rows =
      await manager.query<
        SessionPollAnalyticsRow[]
      >(
        SESSION_POLL_ANALYTICS_QUERY,

        [
          ...parameters,
          limit,
          offset,
        ],
      );

    return rows.map((row) =>
      this.mapPollAnalytics(row),
    );
  }

  // ====================================================
  // MAP POLL ANALYTICS DATABASE ROW
  // ====================================================

  private mapPollAnalytics(
    row: SessionPollAnalyticsRow,
  ): SessionPollAnalytics {
    const totalResponses =
      this.toNonNegativeInteger(
        row.totalResponses,
      );

    const totalParticipants =
      this.toNonNegativeInteger(
        row.totalParticipants,
      );

    const correctResponses =
      this.toNonNegativeInteger(
        row.correctResponses,
      );

    return {
      pollId: row.pollId,

      question: row.question,

      type: row.type,

      status: row.status,

      position:
        this.toNonNegativeInteger(
          row.position,
        ),

      isQuiz: row.isQuiz,

      totalResponses,

      totalParticipants,

      unansweredParticipants: Math.max(
        0,
        totalParticipants - totalResponses,
      ),

      participationRate:
        this.calculatePercentage(
          totalResponses,
          totalParticipants,
        ),

      averageResponseTimeMs:
        this.toNullableNumber(
          row.averageResponseTimeMs,
        ),

      quizAccuracyRate: row.isQuiz
        ? this.calculatePercentage(
            correctResponses,
            totalResponses,
          )
        : null,
    };
  }

  // ====================================================
  // FETCH TOP SCORERS
  // ====================================================

  private async getTopScorers(
    manager: EntityManager,
    parameters: AnalyticsQueryParameter[],
    topLimit: number,
  ): Promise<LeaderboardEntry[]> {
    const rows =
      await manager.query<TopScorerRow[]>(
        SESSION_TOP_SCORERS_QUERY,

        [
          ...parameters,
          topLimit,
        ],
      );

    return rows.map((row) => ({
      rank:
        this.toNonNegativeInteger(
          row.rank,
        ),

      participantId: row.participantId,

      participantName: row.participantName,

      totalScore:
        this.toNonNegativeInteger(
          row.totalScore,
        ),

      attemptedQuestions:
        this.toNonNegativeInteger(
          row.attemptedQuestions,
        ),

      correctAnswers:
        this.toNonNegativeInteger(
          row.correctAnswers,
        ),

      averageResponseTimeMs:
        this.toNullableNumber(
          row.averageResponseTimeMs,
        ),
    }));
  }

  // ====================================================
  // SAFE NUMERIC CONVERSION
  // ====================================================

  private toNonNegativeNumber(
    value: unknown,
  ): number {
    let result: number;

    if (typeof value === 'number') {
      result = value;
    } else if (
      typeof value === 'string' &&
      /^\d+(\.\d+)?$/.test(value)
    ) {
      result = Number(value);
    } else {
      throw new InternalServerErrorException(
        'Invalid analytics numeric value',
      );
    }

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

  // ====================================================
  // SAFE INTEGER CONVERSION
  // ====================================================

  private toNonNegativeInteger(
    value: unknown,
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

  // ====================================================
  // NULLABLE NUMERIC CONVERSION
  // ====================================================

  private toNullableNumber(
    value: unknown,
  ): number | null {
    if (value === null) {
      return null;
    }

    return this.toNonNegativeNumber(
      value,
    );
  }

  // ====================================================
  // PERCENTAGE CALCULATION
  // ====================================================

  private calculatePercentage(
    numerator: number,
    denominator: number,
  ): number {
    if (denominator === 0) {
      return 0;
    }

    return (
      Math.round(
        (numerator / denominator) * 10000,
      ) / 100
    );
  }
}