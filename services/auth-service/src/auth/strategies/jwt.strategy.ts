import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isUUID } from 'class-validator';

import { UserRole } from '../../users/enums/user-role.enum';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(
  Strategy,
  'jwt',
) {
  constructor(configService: ConfigService) {
    const publicKeyPath =
      configService.getOrThrow<string>(
        'JWT_PUBLIC_KEY_PATH',
      );

    const publicKey = readFileSync(
      resolve(publicKeyPath),
      'utf8',
    );

    super({
      jwtFromRequest:
        ExtractJwt.fromAuthHeaderAsBearerToken(),

      secretOrKey: publicKey,

      algorithms: ['RS256'],

      ignoreExpiration: false,

      issuer: configService.getOrThrow<string>(
        'JWT_ISSUER',
      ),

      audience: configService.getOrThrow<string>(
        'JWT_AUDIENCE',
      ),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (
      !payload ||
      typeof payload.sub !== 'string' ||
      !isUUID(payload.sub) ||
      !Object.values(UserRole).includes(payload.role) ||
      typeof payload.exp !== 'number' ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    return {
      userId: payload.sub,
      role: payload.role,
    };
  }
}