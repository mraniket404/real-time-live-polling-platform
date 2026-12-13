import { Injectable } from '@nestjs/common';

import { DataSource } from 'typeorm';

import type { EntityManager } from 'typeorm';

import type {
  AuthenticatedUser,
} from '../../auth/interfaces/authenticated-user.interface';

import type {
  AnalyticsPoll,
  AnalyticsPollContext,
} from '../interfaces/analytics-access.interface';

import type {
  OptionResult,
  PollResults,
  RatingDistribution,
  RatingResult,
} from '../interfaces/poll-results.interface';

import {
  AnalyticsAuthorizationService,
} from './analytics-authorization.service';

interface CountRow {
  count: string;
}

interface OptionResultRow {
  optionId: string;
  text: string;
  position: number;
  votes: string;
}

interface RatingResultRow {
  rating: number;
  count: string;
}

@Injectable()
export class PollResultsService {
  constructor(
    private readonly dataSource: DataSource,

    private readonly authorizationService:
      AnalyticsAuthorizationService,
  ) {}

  // ==================================================
  // GET POLL RESULTS
  // ==================================================

  async getPollResults(
    pollId: string,
    user: AuthenticatedUser,
  ): Promise<PollResults> {
    return this.dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const context =
          await this.authorizationService.authorizePoll(
            manager,
            pollId,
            user,
            'AGGREGATE',
          );

        return this.aggregatePollResults(
          manager,
          context,
        );
      },
    );
  }

  // ==================================================
  // SHARED POLL RESULTS AGGREGATION
  // ==================================================

  /**
   * Aggregates poll results using an existing transaction.
   *
   * The caller must authorize access before invoking
   * this method.
   *
   * Shared by Poll Results and Poll Analytics services.
   */
  async aggregatePollResults(
    manager: EntityManager,
    context: AnalyticsPollContext,
  ): Promise<PollResults> {
    const { session, poll } = context;

    const totalResponses =
      await this.getTotalResponses(
        manager,
        poll.id,
      );

    const totalParticipants =
      await this.getTotalParticipants(
        manager,
        poll,
      );

    const participationRate =
      this.calculatePercentage(
        totalResponses,
        totalParticipants,
      );

    let options: OptionResult[] | null = null;

    let rating: RatingResult | null = null;

    switch (poll.type) {
      case 'SINGLE_CHOICE':

      case 'MULTIPLE_CHOICE':
        options = await this.getOptionResults(
          manager,
          poll.id,
          totalResponses,
        );

        break;

      case 'RATING':
        rating = await this.getRatingResults(
          manager,
          poll,
          totalResponses,
        );

        break;

      case 'SHORT_TEXT':
        break;
    }

    return {
      pollId: poll.id,

      sessionId: session.id,

      question: poll.question,

      type: poll.type,

      status: poll.status,

      isQuiz: poll.isQuiz,

      totalResponses,

      totalParticipants,

      participationRate,

      options,

      rating,

      generatedAt: new Date().toISOString(),
    };
  }

  // ==================================================
  // TOTAL RESPONSES
  // ==================================================

  private async getTotalResponses(
    manager: EntityManager,
    pollId: string,
  ): Promise<number> {
    const rows = await manager.query<CountRow[]>(
      `
        SELECT COUNT(*) AS count
        FROM response.responses
        WHERE poll_id = $1
      `,
      [pollId],
    );

    return Number(rows[0]?.count ?? 0);
  }

  // ==================================================
  // TOTAL ELIGIBLE PARTICIPANTS
  // ==================================================

  private async getTotalParticipants(
    manager: EntityManager,
    poll: AnalyticsPoll,
  ): Promise<number> {
    if (poll.status === 'DRAFT') {
      return 0;
    }

    const rows = await manager.query<CountRow[]>(
      `
        SELECT COUNT(*) AS count
        FROM session.session_participants
        WHERE session_id = $1
          AND joined_at <= COALESCE(
            $2::timestamptz,
            CURRENT_TIMESTAMP
          )
      `,
      [
        poll.sessionId,
        poll.closedAt,
      ],
    );

    return Number(rows[0]?.count ?? 0);
  }

  // ==================================================
  // OPTION DISTRIBUTION
  // ==================================================

  private async getOptionResults(
    manager: EntityManager,
    pollId: string,
    totalResponses: number,
  ): Promise<OptionResult[]> {
    const rows =
      await manager.query<OptionResultRow[]>(
        `
          WITH option_votes AS (
            SELECT
              ro.option_id,
              COUNT(*) AS votes
            FROM response.response_options ro
            INNER JOIN response.responses r
              ON r.id = ro.response_id
            WHERE r.poll_id = $1
            GROUP BY ro.option_id
          )
          SELECT
            o.id AS "optionId",
            o.text,
            o.position,
            COALESCE(v.votes, 0) AS votes
          FROM session.options o
          LEFT JOIN option_votes v
            ON v.option_id = o.id
          WHERE o.poll_id = $1
          ORDER BY o.position ASC, o.id ASC
        `,
        [pollId],
      );

    return rows.map((row) => {
      const votes = Number(row.votes);

      return {
        optionId: row.optionId,

        text: row.text,

        position: row.position,

        votes,

        percentage: this.calculatePercentage(
          votes,
          totalResponses,
        ),
      };
    });
  }

  // ==================================================
  // RATING DISTRIBUTION
  // ==================================================

  private async getRatingResults(
    manager: EntityManager,
    poll: AnalyticsPoll,
    totalResponses: number,
  ): Promise<RatingResult> {
    const min = poll.ratingMin;

    const max = poll.ratingMax;

    if (
      min === null ||
      max === null ||
      min < 1 ||
      max > 10 ||
      min >= max
    ) {
      throw new Error(
        'Invalid rating poll configuration',
      );
    }

    const rows =
      await manager.query<RatingResultRow[]>(
        `
          SELECT
            rating_value AS rating,
            COUNT(*) AS count
          FROM response.responses
          WHERE poll_id = $1
            AND rating_value IS NOT NULL
          GROUP BY rating_value
          ORDER BY rating_value ASC
        `,
        [poll.id],
      );

    const counts = new Map<number, number>();

    let weightedSum = 0;

    let ratingCount = 0;

    for (const row of rows) {
      const count = Number(row.count);

      counts.set(row.rating, count);

      weightedSum += row.rating * count;

      ratingCount += count;
    }

    const distribution: RatingDistribution[] = [];

    for (let value = min; value <= max; value++) {
      const count = counts.get(value) ?? 0;

      distribution.push({
        rating: value,

        count,

        percentage: this.calculatePercentage(
          count,
          totalResponses,
        ),
      });
    }

    const average =
      ratingCount === 0
        ? null
        : this.roundToTwoDecimals(
            weightedSum / ratingCount,
          );

    return {
      min,

      max,

      average,

      distribution,
    };
  }

  // ==================================================
  // PERCENTAGE CALCULATION
  // ==================================================

  private calculatePercentage(
    numerator: number,
    denominator: number,
  ): number {
    if (denominator === 0) {
      return 0;
    }

    return this.roundToTwoDecimals(
      (numerator / denominator) * 100,
    );
  }

  // ==================================================
  // ROUNDING HELPER
  // ==================================================

  private roundToTwoDecimals(
    value: number,
  ): number {
    return Math.round(value * 100) / 100;
  }
}