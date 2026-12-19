import {
  Body,
  Controller,
  Post,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Res,
  Query,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { SkipThrottle } from '@nestjs/throttler';

import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiBearerAuth,
  ApiTooManyRequestsResponse,
  ApiInternalServerErrorResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiBody,
} from '@nestjs/swagger';

import type {
  Request,
  Response,
} from 'express';

import { AuthService } from './auth.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { LoginResponseDto } from './dto/login-response.dto';

import {
  ErrorResponseDto,
} from '../common/dto/error-response.dto';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { UserRole } from '../users/enums/user-role.enum';
import { UserQueryDto } from '../users/dto/user-query.dto';
import { UserStatisticsDto } from '../users/dto/user-statistics.dto';
import { PaginatedUserResponseDto } from '../users/dto/paginated-user-response.dto';

import {
  TrustedOriginGuard,
} from './guards/trusted-origin.guard';

import {
  CurrentUser,
} from './decorators/current-user.decorator';

import type {
  AuthenticatedUser,
} from './interfaces/authenticated-user.interface';

import {
  getRefreshTokenConfig,
} from '../config/refresh-token.config';

import {
  getCorsOrigins,
} from '../config/security.config';

import {
  setRefreshCookie,
  getRefreshCookie,
  clearRefreshCookie,
} from './utils/refresh-cookie.util';

@ApiTags('Authentication')
@Controller('auth')
@SkipThrottle({
  login: true,
  register: true,
})
@ApiInternalServerErrorResponse({
  description: 'Unexpected internal server error',
  type: ErrorResponseDto,
})
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  @SkipThrottle({
    default: true,
    login: true,
    register: false,
  })
  @ApiOperation({
    summary: 'Register a new participant account',
    description:
      'Creates a PARTICIPANT account with a unique email. ' +
      'Passwords are securely hashed using bcrypt. ' +
      'Clients cannot assign ADMIN or HOST roles.',
  })
  @ApiBody({
    type: RegisterDto,
    examples: {
      participant: {
        summary: 'Participant registration',
        value: {
          name: 'Demo Participant',
          email: 'demo@example.com',
          password: 'ExamplePassword@123',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Participant registered successfully',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid registration data',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'Email is already registered',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Registration rate limit exceeded',
    type: ErrorResponseDto,
  })
  async register(
    @Body() registerDto: RegisterDto,
  ): Promise<UserResponseDto> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle({
    default: true,
    login: false,
    register: true,
  })
  @ApiOperation({
    summary: 'Authenticate user and create refresh session',
    description:
      'Returns an RS256 access token and sets a secure ' +
      'HttpOnly refresh cookie. Supports ADMIN, HOST ' +
      'and PARTICIPANT roles.',
  })
  @ApiBody({
    type: LoginDto,
    examples: {
      credentials: {
        summary: 'User login',
        value: {
          email: 'demo@example.com',
          password: 'ExamplePassword@123',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Authentication successful',
    type: LoginResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password',
    type: ErrorResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid login data',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Untrusted request origin',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Login rate limit exceeded',
    type: ErrorResponseDto,
  })
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const origin = request.headers.origin;

    if (
      origin !== undefined &&
      !getCorsOrigins(this.configService).includes(origin)
    ) {
      throw new ForbiddenException(
        'Untrusted request origin',
      );
    }

    const config = getRefreshTokenConfig(
      this.configService,
    );

    const previousToken = getRefreshCookie(
      request,
      config,
    );

    const session =
      await this.authService.login(loginDto);

    if (previousToken) {
      await this.authService.logout(previousToken);
    }

    setRefreshCookie(
      response,
      session.refreshToken,
      session.refreshExpiresAt,
      config,
    );

    response.setHeader(
      'Cache-Control',
      'no-store',
    );

    return session.response;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(TrustedOriginGuard)
  @ApiOperation({
    summary: 'Renew authentication session',
    description:
      'Validates the HttpOnly refresh cookie, rotates ' +
      'the refresh token and issues a new access token. ' +
      'A trusted Origin header is required.',
  })
  @ApiOkResponse({
    description: 'Session refreshed successfully',
    type: LoginResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid, expired or revoked refresh session',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Untrusted request origin',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Refresh request rate limit exceeded',
    type: ErrorResponseDto,
  })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const config = getRefreshTokenConfig(
      this.configService,
    );

    response.setHeader(
      'Cache-Control',
      'no-store',
    );

    const refreshToken = getRefreshCookie(
      request,
      config,
    );

    if (!refreshToken) {
      throw new UnauthorizedException(
        'Refresh token is missing',
      );
    }

    try {
      const session =
        await this.authService.refresh(refreshToken);

      setRefreshCookie(
        response,
        session.refreshToken,
        session.refreshExpiresAt,
        config,
      );

      return session.response;

    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        clearRefreshCookie(response, config);
      }

      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(TrustedOriginGuard)
  @ApiOperation({
    summary: 'Revoke refresh session and log out',
    description:
      'Revokes the refresh token family and clears ' +
      'the browser refresh cookie. A trusted Origin ' +
      'header is required.',
  })
  @ApiNoContentResponse({
    description: 'Logged out successfully',
  })
  @ApiForbiddenResponse({
    description: 'Untrusted request origin',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Logout request rate limit exceeded',
    type: ErrorResponseDto,
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const config = getRefreshTokenConfig(
      this.configService,
    );

    const refreshToken = getRefreshCookie(
      request,
      config,
    );

    await this.authService.logout(refreshToken);

    clearRefreshCookie(response, config);

    response.setHeader(
      'Cache-Control',
      'no-store',
    );
  }

  @Get('admin/users/statistics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get user role statistics',
    description:
      'Returns total users and counts for ADMIN, HOST ' +
      'and PARTICIPANT roles. Requires the ADMIN role.',
  })
  @ApiOkResponse({
    description: 'User statistics retrieved successfully',
    type: UserStatisticsDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid authentication',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions',
    type: ErrorResponseDto,
  })
  async getUserStatistics(): Promise<UserStatisticsDto> {
    return this.authService.getUserStatistics();
  }

  @Get('admin/users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List users for administration',
    description:
      'Returns paginated users with optional name/email ' +
      'search and role filtering. Passwords and refresh ' +
      'credentials are never included.',
  })
  @ApiOkResponse({
    description: 'Users retrieved successfully',
    type: PaginatedUserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid search, role or pagination parameters',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid authentication',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions',
    type: ErrorResponseDto,
  })
  async getUsers(
    @Query() query: UserQueryDto,
  ): Promise<PaginatedUserResponseDto> {
    return this.authService.getUsers(query);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get authenticated user profile',
    description:
      'Returns the current authenticated user profile. ' +
      'Requires a valid Bearer JWT. ' +
      'Password hashes and other sensitive fields ' +
      'are never included in the response.',
  })
  @ApiOkResponse({
    description: 'User profile retrieved successfully',
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description:
      'Missing, invalid or expired token, unavailable ' +
      'account or outdated role claims',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Profile request rate limit exceeded',
    type: ErrorResponseDto,
  })
  async getProfile(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    return this.authService.getProfile(user);
  }
}