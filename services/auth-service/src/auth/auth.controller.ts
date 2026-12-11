import {
  Body,
  Controller,
  Post,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';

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
  ApiBody,
} from '@nestjs/swagger';

import { AuthService } from './auth.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { LoginResponseDto } from './dto/login-response.dto';

import { ErrorResponseDto } from '../common/dto/error-response.dto';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

import type { AuthenticatedUser } from './interfaces/authenticated-user.interface';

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
    summary: 'Authenticate user and issue JWT',
    description:
      'Validates user credentials and returns an RS256 ' +
      'access token. Supports ADMIN, HOST and PARTICIPANT. ' +
      'Token expiry is controlled by server configuration.',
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
  @ApiTooManyRequestsResponse({
    description: 'Login rate limit exceeded',
    type: ErrorResponseDto,
  })
  async login(
    @Body() loginDto: LoginDto,
  ): Promise<LoginResponseDto> {
    return this.authService.login(loginDto);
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