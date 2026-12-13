import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import {
  UserRole,
} from '../../auth/enums/user-role.enum';

import {
  LeaderboardQueryDto,
} from '../dto/leaderboard-query.dto';

import type {
  LeaderboardEntry,
  LeaderboardResponse,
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

@Injectable()
export class LeaderboardService {
  constructor(
    private readonly dataSource: DataSource,

    private readonly authorizationService:
      AnalyticsAuthorizationService,
  ) {}

  /**
   * Returns the authorized, paginated leaderboard
   * for a particular session.
   */
  async getLeaderboard(
    sessionId: string,
    user: AuthenticatedUser,
    query: LeaderboardQueryDto,
  ): Promise<LeaderboardResponse> {
    const { page, limit } = query;

    const offset = (page - 1) * limit;

    return this.dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        // 1. Verify session ownership or membership.

        const session =
          await this.authorizationService.authorizeSession(
            manager,
            sessionId,
            user,
            'AGGREGATE',
          );

        // 2. Determine quiz visibility using
        // the authenticated user's role.

        const includeOpenQuizzes =
          user.role === UserRole.HOST;

        // 3. Retrieve leaderboard summary.

        const summaryRows: LeaderboardSummaryRow[] =
          await manager.query(
            LEADERBOARD_SUMMARY_QUERY,
            [
              session.id,
              includeOpenQuizzes,
            ],
          );

        const summary = summaryRows[0];

        if (!summary) {
          throw new InternalServerErrorException(
            'Unable to retrieve leaderboard summary',
          );
        }

        // 4. Convert database aggregation values.

        const totalParticipants =
          this.toNonNegativeInteger(
            summary.totalParticipants,
            'totalParticipants',
          );

        const totalQuizPolls =
          this.toNonNegativeInteger(
            summary.totalQuizPolls,
            'totalQuizPolls',
          );

        const maximumScore =
          this.toNonNegativeInteger(
            summary.maximumScore,
            'maximumScore',
          );

        // 5. Calculate pagination metadata.

        const totalPages = Math.ceil(
          totalParticipants / limit,
        );

        // 6. Avoid unnecessary ranking queries
        // when the requested page is empty.

        let data: LeaderboardEntry[] = [];

        if (
          totalParticipants > 0 &&
          offset < totalParticipants
        ) {
          const rows: LeaderboardQueryRow[] =
            await manager.query(
              LEADERBOARD_ENTRIES_QUERY,
              [
                session.id,
                includeOpenQuizzes,
                limit,
                offset,
              ],
            );

          data = rows.map((row) =>
            this.mapLeaderboardEntry(row),
          );
        }

        // 7. Construct the final API response.

        return {
          sessionId: session.id,

          sessionTitle: session.title,

          sessionStatus: session.status,

          totalParticipants,

          totalQuizPolls,

          maximumScore,

          data,

          meta: {
            page,
            limit,
            total: totalParticipants,
            totalPages,
          },

          generatedAt: new Date().toISOString(),
        };
      },
    );
  }

  /**
   * Converts a raw PostgreSQL leaderboard row
   * into the public API response format.
   */
  private mapLeaderboardEntry(
    row: LeaderboardQueryRow,
  ): LeaderboardEntry {
    const rank = this.toNonNegativeInteger(
      row.rank,
      'rank',
    );

    if (rank < 1) {
      throw new InternalServerErrorException(
        'Invalid leaderboard rank',
      );
    }

    return {
      rank,

      participantId: row.participantId,

      participantName: row.participantName,

      totalScore: this.toNonNegativeInteger(
        row.totalScore,
        'totalScore',
      ),

      attemptedQuestions:
        this.toNonNegativeInteger(
          row.attemptedQuestions,
          'attemptedQuestions',
        ),

      correctAnswers:
        this.toNonNegativeInteger(
          row.correctAnswers,
          'correctAnswers',
        ),

      averageResponseTimeMs:
        this.toNullableNonNegativeNumber(
          row.averageResponseTimeMs,
          'averageResponseTimeMs',
        ),
    };
  }

  /**
   * Safely converts PostgreSQL bigint values
   * into JavaScript integers.
   */
  private toNonNegativeInteger(
    value: string | number,
    field: string,
  ): number {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number'
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    if (
      typeof value === 'string' &&
      !/^\d+$/.test(value)
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    const parsed = Number(value);

    if (
      !Number.isSafeInteger(parsed) ||
      parsed < 0
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    return parsed;
  }

  /**
   * Converts nullable PostgreSQL numeric values.
   *
   * Null means that response-time information
   * is not available.
   */
  private toNullableNonNegativeNumber(
    value: string | number | null,
    field: string,
  ): number | null {
    if (value === null) {
      return null;
    }

    if (
      typeof value !== 'string' &&
      typeof value !== 'number'
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    if (
      typeof value === 'string' &&
      !/^\d+(\.\d+)?$/.test(value)
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    const parsed = Number(value);

    if (
      !Number.isFinite(parsed) ||
      parsed < 0 ||
      parsed > Number.MAX_SAFE_INTEGER
    ) {
      throw new InternalServerErrorException(
        `Invalid leaderboard value: ${field}`,
      );
    }

    return parsed;
  }
}