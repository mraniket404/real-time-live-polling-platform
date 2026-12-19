import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { QueryFailedError } from 'typeorm';
import { randomBytes } from 'node:crypto';

import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { UserQueryDto } from '../users/dto/user-query.dto';
import { UserStatisticsDto } from '../users/dto/user-statistics.dto';
import { PaginatedUserResponseDto } from '../users/dto/paginated-user-response.dto';

import {
  RefreshTokenService,
} from './refresh-token.service';

import type {
  JwtPayload,
} from './interfaces/jwt-payload.interface';

import type {
  AuthenticatedUser,
} from './interfaces/authenticated-user.interface';

export interface AuthSessionResult {
  response: LoginResponseDto;
  refreshToken: string;
  refreshExpiresAt: Date;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly saltRounds = 12;

  private dummyPasswordHash!: string;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyPasswordHash = await bcrypt.hash(
      randomBytes(32).toString('hex'),
      this.saltRounds,
    );
  }

  private toUserResponse(
    user: User,
  ): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  private async issueAccessToken(
    user: User,
  ): Promise<LoginResponseDto> {
    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
    };

    const accessToken =
      await this.jwtService.signAsync(payload);

    const expiresIn = Number(
      this.configService.getOrThrow<string>(
        'JWT_ACCESS_TOKEN_TTL',
      ),
    );

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user: this.toUserResponse(user),
    };
  }

  async register(
    registerDto: RegisterDto,
  ): Promise<UserResponseDto> {
    const { name, email, password } = registerDto;

    const existingUser =
      await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException(
        'Email is already registered',
      );
    }

    const passwordHash = await bcrypt.hash(
      password,
      this.saltRounds,
    );

    try {
      const user = await this.usersService.create({
        name,
        email,
        passwordHash,
      });

      return this.toUserResponse(user);

    } catch (error: unknown) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          detail?: string;
        };

        if (
          driverError.code === '23505' &&
          driverError.detail?.includes('(email)=')
        ) {
          throw new ConflictException(
            'Email is already registered',
          );
        }
      }

      throw error;
    }
  }

  async login(
    loginDto: LoginDto,
  ): Promise<AuthSessionResult> {
    const { email, password } = loginDto;

    const user =
      await this.usersService.findByEmailWithPassword(
        email,
      );

    const passwordHash =
      user?.passwordHash ?? this.dummyPasswordHash;

    const isPasswordValid = await bcrypt.compare(
      password,
      passwordHash,
    );

    if (!user || !isPasswordValid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const response =
      await this.issueAccessToken(user);

    const session =
      await this.refreshTokenService.createSession(
        user.id,
      );

    return {
      response,
      refreshToken: session.refreshToken,
      refreshExpiresAt: session.expiresAt,
    };
  }

  async refresh(
    refreshToken: string,
  ): Promise<AuthSessionResult> {
    const session =
      await this.refreshTokenService.rotateToken(
        refreshToken,
      );

    const response =
      await this.issueAccessToken(session.user);

    return {
      response,
      refreshToken: session.refreshToken,
      refreshExpiresAt: session.expiresAt,
    };
  }

  async logout(
    refreshToken: string | null,
  ): Promise<void> {
    if (!refreshToken) {
      return;
    }

    await this.refreshTokenService.revokeSession(
      refreshToken,
    );
  }

  async getProfile(
    authenticatedUser: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.findById(
      authenticatedUser.userId,
    );

    if (!user) {
      throw new UnauthorizedException(
        'User account is no longer available',
      );
    }

    if (user.role !== authenticatedUser.role) {
      throw new UnauthorizedException(
        'User permissions have changed. Please log in again.',
      );
    }

    return this.toUserResponse(user);
  }

  async getUserStatistics(): Promise<UserStatisticsDto> {
    return this.usersService.getStatistics();
  }

  async getUsers(
    query: UserQueryDto,
  ): Promise<PaginatedUserResponseDto> {
    return this.usersService.findUsers(query);
  }
}