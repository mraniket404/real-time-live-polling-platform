import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import { LeaderboardQueryDto } from '../dto/leaderboard-query.dto';

import { LeaderboardResponseDto } from '../dto/analytics-response.dto';

import type { LeaderboardResponse } from '../interfaces/leaderboard.interface';

import { LeaderboardService } from '../services/leaderboard.service';

@ApiTags('Leaderboard')
@ApiBearerAuth()
@Controller('sessions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.HOST, UserRole.PARTICIPANT)
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get(':sessionId/leaderboard')
  @ApiOperation({
    summary: 'Get session quiz leaderboard',
    description:
      'Returns a paginated quiz leaderboard with participant ' +
      'scores, rankings, attempted questions, correct answers, ' +
      'and average response times. Session owners can view ' +
      'open and closed quiz scores. Joined participants can ' +
      'view closed quiz scores only.',
  })
  @ApiParam({
    name: 'sessionId',
    description: 'Unique identifier of the session',
    type: String,
    format: 'uuid',
    required: true,
  })
  @ApiOkResponse({
    description: 'Leaderboard retrieved successfully',
    type: LeaderboardResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session UUID or pagination parameters',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid, or expired access token',
  })
  @ApiForbiddenResponse({
    description: 'User is not authorized to access this leaderboard',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected error while retrieving leaderboard',
  })
  async getLeaderboard(
    @Param('sessionId', ParseUUIDPipe)
    sessionId: string,

    @CurrentUser()
    user: AuthenticatedUser,

    @Query()
    query: LeaderboardQueryDto,
  ): Promise<LeaderboardResponse> {
    return this.leaderboardService.getLeaderboard(sessionId, user, query);
  }
}
