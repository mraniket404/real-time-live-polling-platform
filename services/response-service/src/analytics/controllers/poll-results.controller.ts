import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { UserRole } from '../../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface';

import type { PollResults } from '../interfaces/poll-results.interface';

import { PollResultsResponseDto } from '../dto/analytics-response.dto';

import { PollResultsService } from '../services/poll-results.service';

@ApiTags('Poll Results')
@ApiBearerAuth()
@Controller('polls')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.HOST, UserRole.PARTICIPANT)
export class PollResultsController {
  constructor(private readonly pollResultsService: PollResultsService) {}

  @Get(':pollId/results')
  @ApiOperation({
    summary: 'Get aggregated poll results',
    description:
      'Returns persisted response counts, participation rate, ' +
      'option distribution or rating statistics. ' +
      'Participants cannot view open quiz results.',
  })
  @ApiParam({
    name: 'pollId',
    description: 'Poll UUID',
    type: String,
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Poll results returned successfully',
    type: PollResultsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid poll UUID',
  })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Poll results access denied',
  })
  @ApiResponse({
    status: 404,
    description: 'Poll not found',
  })
  @ApiResponse({
    status: 500,
    description: 'Unexpected internal error',
  })
  async getPollResults(
    @Param('pollId', ParseUUIDPipe)
    pollId: string,

    @CurrentUser()
    user: AuthenticatedUser,
  ): Promise<PollResults> {
    return this.pollResultsService.getPollResults(pollId, user);
  }
}
