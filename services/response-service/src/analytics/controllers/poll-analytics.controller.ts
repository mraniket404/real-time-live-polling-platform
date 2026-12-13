import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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

import type { PollAnalytics } from '../interfaces/poll-analytics.interface';

import { PollAnalyticsResponseDto } from '../dto/analytics-response.dto';

import { PollAnalyticsService } from '../services/poll-analytics.service';

@ApiTags('Poll Analytics')
@ApiBearerAuth()
@Controller('polls')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.HOST)
export class PollAnalyticsController {
  constructor(private readonly pollAnalyticsService: PollAnalyticsService) {}

  @Get(':pollId/analytics')
  @ApiOperation({
    summary: 'Get detailed poll analytics',
    description:
      'Returns participation, response distribution, ' +
      'response time, quiz scoring and short-text ' +
      'statistics for the poll-owning host.',
  })
  @ApiParam({
    name: 'pollId',
    type: String,
    format: 'uuid',
    description: 'Unique poll identifier',
  })
  @ApiOkResponse({
    description: 'Poll analytics retrieved successfully',
    type: PollAnalyticsResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll identifier',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  @ApiInternalServerErrorResponse({
    description: 'Internal analytics processing error',
  })
  async getPollAnalytics(
    @Param('pollId', ParseUUIDPipe)
    pollId: string,

    @CurrentUser()
    user: AuthenticatedUser,
  ): Promise<PollAnalytics> {
    return this.pollAnalyticsService.getPollAnalytics(pollId, user);
  }
}
