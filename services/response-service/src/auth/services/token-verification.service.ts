import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createPublicKey } from 'node:crypto';

import { z } from 'zod';

import { UserRole } from '../enums/user-role.enum';

import type {
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

const tokenPayloadSchema = z.object({
  sub: z.uuid(),

  role: z.enum(UserRole),

  exp: z.number().int().positive(),
});

@Injectable()
export class TokenVerificationService {
  private readonly publicKey: string;

  private readonly issuer: string;

  private readonly audience: string;

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    const publicKeyPath =
      configService.getOrThrow<string>(
        'JWT_PUBLIC_KEY_PATH',
      );

    this.publicKey = readFileSync(
      resolve(publicKeyPath),
      'utf8',
    );

    const key = createPublicKey(this.publicKey);

    if (key.asymmetricKeyType !== 'rsa') {
      throw new Error(
        'JWT public key must be an RSA public key',
      );
    }

    this.issuer =
      configService.getOrThrow<string>(
        'JWT_ISSUER',
      );

    this.audience =
      configService.getOrThrow<string>(
        'JWT_AUDIENCE',
      );
  }

  async verify(
    token: string,
  ): Promise<AuthenticatedUser> {
    if (
      typeof token !== 'string' ||
      token.length === 0 ||
      token.length > 8192
    ) {
      throw new UnauthorizedException(
        'Invalid access token',
      );
    }

    try {
      const payload =
        await this.jwtService.verifyAsync(token, {
          publicKey: this.publicKey,

          algorithms: ['RS256'],

          issuer: this.issuer,

          audience: this.audience,

          ignoreExpiration: false,
        });

      const parsed =
        tokenPayloadSchema.safeParse(payload);

      if (!parsed.success) {
        throw new Error('Invalid token claims');
      }

      return {
        userId: parsed.data.sub,

        role: parsed.data.role,

        expiresAt: parsed.data.exp * 1000,
      };
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }
  }
}