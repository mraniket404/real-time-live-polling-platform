import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNoContentResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiServiceUnavailableResponse,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { SkipThrottle } from '@nestjs/throttler';

import { SessionsService } from './sessions.service';
import { SessionJoiningService } from './session-joining.service';

import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { SessionQueryDto } from './dto/session-query.dto';
import { SessionResponseDto } from './dto/session-response.dto';
import { PaginatedSessionResponseDto } from './dto/paginated-session-response.dto';

import { JoinSessionDto } from './dto/join-session.dto';
import { JoinSessionResponseDto } from './dto/join-session-response.dto';
import { SessionStateResponseDto } from './dto/session-state-response.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../auth/enums/user-role.enum';

import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';

import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';

@ApiTags('Sessions')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Authentication required',
})
@ApiForbiddenResponse({
  description: 'Insufficient permissions',
})
@ApiTooManyRequestsResponse({
  description: 'Rate limit exceeded',
})
@Controller('sessions')
@UseGuards(
  JwtAuthGuard,
  RolesGuard,
  UserThrottlerGuard,
)
@SkipThrottle({ join: true, submit: true })
@Roles(UserRole.HOST)
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly sessionJoiningService: SessionJoiningService,
  ) {}

  // 01 - CREATE SESSION

  @Post()
  @ApiOperation({
    summary: 'Create a new draft session',
  })
  @ApiCreatedResponse({
    type: SessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session data',
  })
  @ApiServiceUnavailableResponse({
    description: 'Unable to generate unique join code',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSessionDto,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.create(
      user.userId,
      dto,
    );
  }

  // 02 - LIST SESSIONS

  @Get()
  @ApiOperation({
    summary: 'List owned sessions with search and pagination',
  })
  @ApiOkResponse({
    type: PaginatedSessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid query parameters',
  })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SessionQueryDto,
  ): Promise<PaginatedSessionResponseDto> {
    return this.sessionsService.findAll(
      user.userId,
      query,
    );
  }

  // 03 - JOIN LIVE SESSION

  @Post('join')
  @Roles(UserRole.PARTICIPANT)
  @SkipThrottle({ default: true, join: false, submit: true })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Join a live session using its join code',
    description:
      'Creates participant membership or returns existing membership with currently active polls.',
  })
  @ApiOkResponse({
    type: JoinSessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid join code format',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Only live sessions can be joined',
  })
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: JoinSessionDto,
  ): Promise<JoinSessionResponseDto> {
    return this.sessionJoiningService.join(
      user.userId,
      dto,
    );
  }

  // 04 - GET PARTICIPANT SESSION STATE

  @Get(':id/state')
  @Roles(UserRole.PARTICIPANT)
  @ApiOperation({
    summary: 'Get current participant session state',
    description:
      'Returns the current session and active polls for an existing participant membership. Supports browser refresh and reconnect recovery.',
  })
  @ApiOkResponse({
    type: SessionStateResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session ID',
  })
  @ApiNotFoundResponse({
    description: 'Session not found or not accessible',
  })
  getState(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SessionStateResponseDto> {
    return this.sessionJoiningService.getState(
      user.userId,
      id,
    );
  }

  // 05 - GET SESSION DETAILS

  @Get(':id')
  @ApiOperation({
    summary: 'Get an owned session',
  })
  @ApiOkResponse({
    type: SessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session ID',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.findOne(
      user.userId,
      id,
    );
  }

  // 06 - UPDATE SESSION

  @Patch(':id')
  @ApiOperation({
    summary: 'Update an owned draft session',
  })
  @ApiOkResponse({
    type: SessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid update data',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Only draft sessions can be updated',
  })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.update(
      user.userId,
      id,
      dto,
    );
  }

  // 07 - DELETE SESSION

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an owned draft session',
  })
  @ApiNoContentResponse({
    description: 'Session deleted successfully',
  })
  @ApiBadRequestResponse({
    description: 'Invalid session ID',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Session cannot be deleted',
  })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.sessionsService.remove(
      user.userId,
      id,
    );
  }

  // 08 - START SESSION

  @Post(':id/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Start an owned draft session',
  })
  @ApiOkResponse({
    type: SessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session ID',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Only draft sessions can be started',
  })
  start(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.start(
      user.userId,
      id,
    );
  }

  // 09 - END SESSION

  @Post(':id/end')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'End an owned live session',
  })
  @ApiOkResponse({
    type: SessionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid session ID',
  })
  @ApiNotFoundResponse({
    description: 'Session not found',
  })
  @ApiConflictResponse({
    description: 'Only live sessions can be ended',
  })
  end(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.end(
      user.userId,
      id,
    );
  }
}