import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { generateKeyPairSync } from 'node:crypto';
import {
  mkdtempSync,
  writeFileSync,
  rmSync,
} from 'node:fs';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { JwtStrategy } from './jwt.strategy';
import { UserRole } from '../../users/enums/user-role.enum';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let tempDirectory: string;

  const userId =
    '00000000-0000-4000-8000-000000000001';

  const validPayload: JwtPayload = {
    sub: userId,
    role: UserRole.PARTICIPANT,
    exp: Math.floor(Date.now() / 1000) + 900,
  };

  beforeAll(() => {
    tempDirectory = mkdtempSync(
      join(tmpdir(), 'jwt-strategy-test-'),
    );

    const { publicKey } = generateKeyPairSync(
      'rsa',
      {
        modulusLength: 2048,
        publicKeyEncoding: {
          type: 'spki',
          format: 'pem',
        },
        privateKeyEncoding: {
          type: 'pkcs8',
          format: 'pem',
        },
      },
    );

    const publicKeyPath = join(
      tempDirectory,
      'public.pem',
    );

    writeFileSync(publicKeyPath, publicKey);

    const configService = new ConfigService({
      JWT_PUBLIC_KEY_PATH: publicKeyPath,
      JWT_ISSUER: 'live-polling-auth',
      JWT_AUDIENCE: 'live-polling-platform',
    });

    strategy = new JwtStrategy(configService);
  }, 15000);

  afterAll(() => {
    if (tempDirectory) {
      rmSync(tempDirectory, {
        recursive: true,
        force: true,
      });
    }
  });

  it.each([
    UserRole.ADMIN,
    UserRole.HOST,
    UserRole.PARTICIPANT,
  ])(
    'should accept a valid %s payload',
    (role) => {
      const result = strategy.validate({
        ...validPayload,
        role,
      });

      expect(result).toEqual({
        userId,
        role,
      });
    },
  );

  it('should reject missing subject', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        sub: '',
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should reject invalid UUID', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        sub: 'invalid-user-id',
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should reject invalid role', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        role: 'SUPER_ADMIN' as UserRole,
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should reject missing role', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        role: undefined as unknown as UserRole,
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should reject missing expiration', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        exp: undefined,
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should reject expired payload', () => {
    expect(() =>
      strategy.validate({
        ...validPayload,
        exp: Math.floor(Date.now() / 1000) - 60,
      }),
    ).toThrow(UnauthorizedException);
  });

  it('should return only required identity fields', () => {
    const payload = {
      ...validPayload,
      email: 'test@example.com',
      passwordHash: 'sensitive-data',
    };

    const result = strategy.validate(payload);

    expect(result).not.toHaveProperty('email');
    expect(result).not.toHaveProperty('passwordHash');
    expect(Object.keys(result)).toHaveLength(2);
  });
});