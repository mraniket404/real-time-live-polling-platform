import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { InjectRepository } from '@nestjs/typeorm';

import {
  DataSource,
  EntityManager,
  IsNull,
  Repository,
} from 'typeorm';

import {
  randomBytes,
  randomUUID,
  createHash,
} from 'node:crypto';

import { RefreshToken } from './entities/refresh-token.entity';

import { User } from '../users/entities/user.entity';

import {
  getRefreshTokenConfig,
} from '../config/refresh-token.config';

export interface RefreshSession {
  refreshToken: string;
  expiresAt: Date;
}

export interface RotatedRefreshSession
  extends RefreshSession {
  user: User;
}

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository:
      Repository<RefreshToken>,

    private readonly dataSource: DataSource,

    private readonly configService: ConfigService,
  ) {}

  private generateToken(): string {
    return randomBytes(64).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  private isValidToken(token: string): boolean {
    return /^[A-Za-z0-9_-]{86}$/.test(token);
  }

  async createSession(
    userId: string,
  ): Promise<RefreshSession> {
    const config = getRefreshTokenConfig(
      this.configService,
    );

    const refreshToken = this.generateToken();

    const expiresAt = new Date(
      Date.now() + config.ttl * 1000,
    );

    const entity =
      this.refreshTokenRepository.create({
        userId,
        tokenHash: this.hashToken(refreshToken),
        familyId: randomUUID(),
        expiresAt,
        revokedAt: null,
        replacedByTokenId: null,
      });

    await this.refreshTokenRepository.save(entity);

    return {
      refreshToken,
      expiresAt,
    };
  }

  private async lockFamily(
    manager: EntityManager,
    familyId: string,
  ): Promise<void> {
    await manager.query(
      `
        SELECT pg_advisory_xact_lock(
          hashtextextended($1::text, 0::bigint)
        )
      `,
      [familyId],
    );
  }

  private async revokeFamily(
    manager: EntityManager,
    familyId: string,
  ): Promise<void> {
    await manager.getRepository(RefreshToken).update(
      {
        familyId,
        revokedAt: IsNull(),
      },
      {
        revokedAt: new Date(),
      },
    );
  }

  async rotateToken(
    refreshToken: string,
  ): Promise<RotatedRefreshSession> {
    if (!this.isValidToken(refreshToken)) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    const tokenHash = this.hashToken(refreshToken);

    const result = await this.dataSource.transaction(
      'READ COMMITTED',
      async (
        manager,
      ): Promise<RotatedRefreshSession | null> => {
        const repository =
          manager.getRepository(RefreshToken);

        const initialToken = await repository.findOne({
          where: {
            tokenHash,
          },
        });

        if (!initialToken) {
          return null;
        }

        await this.lockFamily(
          manager,
          initialToken.familyId,
        );

        const existingToken = await repository.findOne({
          where: {
            id: initialToken.id,
          },
        });

        if (!existingToken) {
          return null;
        }

        const now = new Date();

        if (existingToken.revokedAt) {
          await this.revokeFamily(
            manager,
            existingToken.familyId,
          );

          return null;
        }

        if (
          existingToken.expiresAt.getTime() <=
          now.getTime()
        ) {
          await this.revokeFamily(
            manager,
            existingToken.familyId,
          );

          return null;
        }

        const user = await manager
          .getRepository(User)
          .findOne({
            where: {
              id: existingToken.userId,
            },
          });

        if (!user) {
          await this.revokeFamily(
            manager,
            existingToken.familyId,
          );

          return null;
        }

        const newRefreshToken = this.generateToken();

        const replacement = repository.create({
          userId: existingToken.userId,

          tokenHash: this.hashToken(
            newRefreshToken,
          ),

          familyId: existingToken.familyId,

          expiresAt: existingToken.expiresAt,

          revokedAt: null,

          replacedByTokenId: null,
        });

        const savedReplacement =
          await repository.save(replacement);

        await repository.update(
          {
            id: existingToken.id,
          },
          {
            revokedAt: now,

            replacedByTokenId:
              savedReplacement.id,
          },
        );

        return {
          refreshToken: newRefreshToken,

          expiresAt: savedReplacement.expiresAt,

          user,
        };
      },
    );

    if (!result) {
      throw new UnauthorizedException(
        'Refresh session is invalid or expired. Please log in again.',
      );
    }

    return result;
  }

  async revokeSession(
    refreshToken: string,
  ): Promise<void> {
    if (!this.isValidToken(refreshToken)) {
      return;
    }

    const tokenHash = this.hashToken(refreshToken);

    await this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const repository =
          manager.getRepository(RefreshToken);

        const existingToken = await repository.findOne({
          where: {
            tokenHash,
          },
        });

        if (!existingToken) {
          return;
        }

        await this.lockFamily(
          manager,
          existingToken.familyId,
        );

        await this.revokeFamily(
          manager,
          existingToken.familyId,
        );
      },
    );
  }
}