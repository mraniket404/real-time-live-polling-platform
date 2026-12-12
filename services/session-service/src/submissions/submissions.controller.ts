
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiTooManyRequestsResponse,
  ApiOkResponse,
} from '@nestjs/swagger';

import { SkipThrottle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../auth/enums/user-role.enum';

import type {
  AuthenticatedUser,
} from '../auth/interfaces/authenticated-user.interface';

import {
  UserThrottlerGuard,
} from '../common/guards/user-throttler.guard';

import { SubmissionsService } from './submissions.service';
import { SubmitResponseDto } from './dto/submit-response.dto';
import { SubmissionResponseDto } from './dto/submission-response.dto';

@ApiTags('Submissions')
@ApiBearerAuth()
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
@ApiTooManyRequestsResponse()
@Roles(UserRole.PARTICIPANT)
@UseGuards(
  JwtAuthGuard,
  RolesGuard,
  UserThrottlerGuard,
)
@SkipThrottle({
  join: true,
  submit: true,
})
@Controller()
export class SubmissionsController {
  constructor(
    private readonly submissionsService: SubmissionsService,
  ) {}

  @Post('polls/:id/responses')
  @HttpCode(HttpStatus.ACCEPTED)
  @SkipThrottle({
    default: true,
    join: true,
    submit: false,
  })
  @ApiOperation({
    summary: 'Submit a poll response',
  })
  @ApiAcceptedResponse({
    type: SubmissionResponseDto,
  })
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  @ApiNotFoundResponse()
  submit(
    @Param('id', ParseUUIDPipe)
    pollId: string,

    @CurrentUser()
    user: AuthenticatedUser,

    @Body()
    dto: SubmitResponseDto,
  ) {
    return this.submissionsService.submit(
      pollId,
      user.userId,
      dto,
    );
  }

  @Get('submissions/:id/status')
  @ApiOperation({
    summary: 'Get submission processing status',
  })
  @ApiOkResponse({
    description: 'Current submission status',
  })
  @ApiNotFoundResponse()
  getStatus(
    @Param('id', ParseUUIDPipe)
    submissionId: string,

    @CurrentUser()
    user: AuthenticatedUser,
  ) {
    return this.submissionsService.getStatus(
      submissionId,
      user.userId,
    );
  }
}
