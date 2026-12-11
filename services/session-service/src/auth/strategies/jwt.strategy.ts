import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { isUUID } from 'class-validator';

import { getJwtVerificationConfig } from '../../config/jwt.config';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { UserRole } from '../enums/user-role.enum';

@Injectable()
export class JwtStrategy extends PassportStrategy(
  Strategy,
  'jwt',
) {
  constructor(configService: ConfigService) {
    const config = getJwtVerificationConfig(configService);

    super({
      jwtFromRequest:
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.publicKey,
      algorithms: ['RS256'],
      ignoreExpiration: false,
      issuer: config.issuer,
      audience: config.audience,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (
      !payload ||
      typeof payload.sub !== 'string' ||
      !isUUID(payload.sub)
    ) {
      throw new UnauthorizedException(
        'Invalid token subject',
      );
    }

    if (!Object.values(UserRole).includes(payload.role)) {
      throw new UnauthorizedException(
        'Invalid token role',
      );
    }

    if (
      typeof payload.exp !== 'number' ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException(
        'Invalid or expired token',
      );
    }

    return {
      userId: payload.sub,
      role: payload.role,
    };
  }
}