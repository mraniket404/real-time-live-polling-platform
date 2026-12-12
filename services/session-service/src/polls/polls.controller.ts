
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { SkipThrottle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../auth/enums/user-role.enum';

import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';

import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';

import { PollsService } from './polls.service';

import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { PollResponseDto } from './dto/poll-response.dto';
import { PollQueryDto } from './dto/poll-query.dto';
import { PaginatedPollResponseDto } from './dto/paginated-poll-response.dto';

@ApiTags('Polls')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Missing or invalid access token',
})
@ApiForbiddenResponse({
  description: 'Host role required',
})
@ApiTooManyRequestsResponse({
  description: 'Rate limit exceeded',
})
@UseGuards(
  JwtAuthGuard,
  RolesGuard,
  UserThrottlerGuard,
)
@SkipThrottle({ join: true, submit: true })
@Roles(UserRole.HOST)
@Controller()
export class PollsController {
  constructor(
    private readonly pollsService: PollsService,
  ) {}

  // Create a new poll.
  @Post('sessions/:id/polls')
  @ApiOperation({
    summary: 'Create a poll in an owned session',
  })
  @ApiCreatedResponse({
    description: 'Poll created successfully',
    type: PollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll configuration',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Session has already ended',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
    @Body() dto: CreatePollDto,
  ): Promise<PollResponseDto> {
    return this.pollsService.create(
      user.userId,
      sessionId,
      dto,
    );
  }

  // Search, filter and paginate session polls.
  @Get('sessions/:id/polls')
  @ApiOperation({
    summary: 'Search, filter and paginate session polls',
  })
  @ApiOkResponse({
    description: 'Paginated session polls retrieved',
    type: PaginatedPollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid UUID or query parameters',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
    @Query() query: PollQueryDto,
  ): Promise<PaginatedPollResponseDto> {
    return this.pollsService.findAll(
      user.userId,
      sessionId,
      query,
    );
  }

  // Retrieve a particular poll.
  @Get('polls/:id')
  @ApiOperation({
    summary: 'Retrieve an owned poll',
  })
  @ApiOkResponse({
    description: 'Poll retrieved successfully',
    type: PollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll UUID',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) pollId: string,
  ): Promise<PollResponseDto> {
    return this.pollsService.findOne(
      user.userId,
      pollId,
    );
  }

  // Update an owned draft poll.
  @Patch('polls/:id')
  @ApiOperation({
    summary: 'Update an owned draft poll',
  })
  @ApiOkResponse({
    description: 'Poll updated successfully',
    type: PollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll configuration or UUID',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  @ApiConflictResponse({
    description: 'Poll cannot be modified in its current state',
  })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) pollId: string,
    @Body() dto: UpdatePollDto,
  ): Promise<PollResponseDto> {
    return this.pollsService.update(
      user.userId,
      pollId,
      dto,
    );
  }

  // Delete an owned draft poll.
  @Delete('polls/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an owned draft poll',
  })
  @ApiNoContentResponse({
    description: 'Poll deleted successfully',
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll UUID',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  @ApiConflictResponse({
    description: 'Poll cannot be deleted',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) pollId: string,
  ): Promise<void> {
    await this.pollsService.remove(
      user.userId,
      pollId,
    );
  }

  // Open a draft poll.
  @Post('polls/:id/open')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Open a draft poll in a live session',
  })
  @ApiOkResponse({
    description: 'Poll opened successfully',
    type: PollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll UUID or configuration',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  @ApiConflictResponse({
    description: 'Poll cannot be opened',
  })
  open(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) pollId: string,
  ): Promise<PollResponseDto> {
    return this.pollsService.open(
      user.userId,
      pollId,
    );
  }

  // Close an open poll.
  @Post('polls/:id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Close an open poll in a live session',
  })
  @ApiOkResponse({
    description: 'Poll closed successfully',
    type: PollResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid poll UUID',
  })
  @ApiNotFoundResponse({
    description: 'Poll not found',
  })
  @ApiConflictResponse({
    description: 'Poll cannot be closed',
  })
  close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) pollId: string,
  ): Promise<PollResponseDto> {
    return this.pollsService.close(
      user.userId,
      pollId,
    );
  }
}
