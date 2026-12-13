import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import { SessionAnalyticsQueryDto } from '../dto/session-analytics-query.dto';

import { SessionAnalyticsResponseDto } from '../dto/analytics-response.dto';

import type { SessionAnalyticsResponse } from '../interfaces/session-analytics.interface';

import { SessionAnalyticsService } from '../services/session-analytics.service';

@ApiTags('Session Analytics')
@ApiBearerAuth()
@Controller('sessions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.HOST)
export class SessionAnalyticsController {
  constructor(
    private readonly sessionAnalyticsService: SessionAnalyticsService,
  ) {}

  @Get(':sessionId/analytics')
  @ApiOperation({
    summary: 'Get complete session analytics',
    description:
      'Returns session participation statistics, ' +
      'poll type and status distributions, response ' +
      'time statistics, quiz performance, top scorers ' +
      'and paginated poll-wise analytics. Only the ' +
      'session owner can access this endpoint. ' +
      'Date filters apply to poll opening timestamps.',
  })
  @ApiParam({
    name: 'sessionId',
    description: 'Unique session identifier',
    format: 'uuid',
    type: String,
  })
  @ApiOkResponse({
    description: 'Session analytics retrieved successfully',
    type: SessionAnalyticsResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid session UUID, filters, pagination ' + 'parameters or date range',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid or expired access token',
  })
  @ApiForbiddenResponse({
    description: 'User is not a host or does not own the session',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected analytics processing error',
  })
  async getSessionAnalytics(
    @Param('sessionId', ParseUUIDPipe)
    sessionId: string,

    @CurrentUser()
    user: AuthenticatedUser,

    @Query()
    query: SessionAnalyticsQueryDto,
  ): Promise<SessionAnalyticsResponse> {
    return this.sessionAnalyticsService.getSessionAnalytics(
      sessionId,
      user,
      query,
    );
  }
}
