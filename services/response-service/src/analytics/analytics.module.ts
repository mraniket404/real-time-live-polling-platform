import { Module } from '@nestjs/common';

import {
  AuthModule,
} from '../auth/auth.module';

// ======================================================
// CONTROLLERS
// ======================================================

import {
  PollResultsController,
} from './controllers/poll-results.controller';

import {
  LeaderboardController,
} from './controllers/leaderboard.controller';

import {
  PollAnalyticsController,
} from './controllers/poll-analytics.controller';

import {
  SessionAnalyticsController,
} from './controllers/session-analytics.controller';

// ======================================================
// SERVICES
// ======================================================

import {
  AnalyticsAuthorizationService,
} from './services/analytics-authorization.service';

import {
  PollResultsService,
} from './services/poll-results.service';

import {
  LeaderboardService,
} from './services/leaderboard.service';

import {
  PollAnalyticsService,
} from './services/poll-analytics.service';

import {
  SessionAnalyticsService,
} from './services/session-analytics.service';

// ======================================================
// ANALYTICS MODULE
// ======================================================

@Module({
  imports: [
    AuthModule,
  ],

  controllers: [
    PollResultsController,
    LeaderboardController,
    PollAnalyticsController,
    SessionAnalyticsController,
  ],

  providers: [
    AnalyticsAuthorizationService,
    PollResultsService,
    LeaderboardService,
    PollAnalyticsService,
    SessionAnalyticsService,
  ],

  exports: [
    AnalyticsAuthorizationService,
    PollResultsService,
    LeaderboardService,
    PollAnalyticsService,
    SessionAnalyticsService,
  ],
})
export class AnalyticsModule {}