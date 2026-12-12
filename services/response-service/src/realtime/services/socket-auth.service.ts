import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { readFileSync } from 'node:fs';
import { createPublicKey } from 'node:crypto';
import { resolve } from 'node:path';
import { z } from 'zod';

import type {
  AuthenticatedSocket,
  SocketUser,
} from '../interfaces/authenticated-socket.interface';

const jwtPayloadSchema = z.object({
  sub: z.string().uuid(),

  role: z.enum([
    'ADMIN',
    'HOST',
    'PARTICIPANT',
  ]),

  exp: z.number().int().positive(),
});

@Injectable()
export class SocketAuthService {
  private readonly publicKey: string;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    const publicKeyPath = resolve(
      configService.getOrThrow<string>(
        'JWT_PUBLIC_KEY_PATH',
      ),
    );

    this.publicKey = readFileSync(
      publicKeyPath,
      'utf8',
    );

    const key = createPublicKey(this.publicKey);

    if (key.asymmetricKeyType !== 'rsa') {
      throw new Error(
        'JWT public key must be an RSA key',
      );
    }

    this.issuer = configService.getOrThrow<string>(
      'JWT_ISSUER',
    );

    this.audience = configService.getOrThrow<string>(
      'JWT_AUDIENCE',
    );
  }

  async authenticate(
    socket: AuthenticatedSocket,
  ): Promise<SocketUser> {
    const token: unknown =
      socket.handshake.auth?.token;

    if (
      typeof token !== 'string' ||
      token.length === 0 ||
      token.length > 8192
    ) {
      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    try {
      const decoded: unknown =
        await this.jwtService.verifyAsync(token, {
          publicKey: this.publicKey,
          algorithms: ['RS256'],
          issuer: this.issuer,
          audience: this.audience,
          ignoreExpiration: false,
        });

      const payload = jwtPayloadSchema.parse(decoded);

      if (payload.exp * 1000 <= Date.now()) {
        throw new Error('Token expired');
      }

      return {
        userId: payload.sub,
        role: payload.role,
        expiresAt: payload.exp * 1000,
      };
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }
  }
}